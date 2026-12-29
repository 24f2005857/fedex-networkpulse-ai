
from sqlalchemy import create_engine, select, func
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models import (
    EvidenceRecord,
    Hub,
    Hypothesis,
    Incident,
    Investigation,
    TelemetryEvent,
)
from app.services.telemetry import generate_telemetry
from app.services.investigation import run_investigation


def create_test_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=engine)

    TestSession = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    return TestSession()


def seed_test_hubs(db):
    hubs = [
        Hub(
            hub_code="MAA01",
            name="Chennai Distribution Hub",
            city="Chennai",
            state="Tamil Nadu",
        ),
        Hub(
            hub_code="BLR01",
            name="Bengaluru Distribution Hub",
            city="Bengaluru",
            state="Karnataka",
        ),
        Hub(
            hub_code="BOM01",
            name="Mumbai Distribution Hub",
            city="Mumbai",
            state="Maharashtra",
        ),
        Hub(
            hub_code="DEL01",
            name="Delhi Distribution Hub",
            city="Delhi",
            state="Delhi",
        ),
    ]

    db.add_all(hubs)
    db.commit()


def test_normal_scenario_creates_four_events_and_no_incidents():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generated, created = generate_telemetry(db, "normal")

        assert generated == 4
        assert created == 0

        events = db.scalars(select(TelemetryEvent)).all()
        incidents = db.scalars(select(Incident)).all()

        assert len(events) == 4
        assert len(incidents) == 0
        assert all(not event.is_anomaly for event in events)
    finally:
        db.close()


def test_scanning_failure_creates_bengaluru_incident():
    db = create_test_session()

    try:
        seed_test_hubs(db)

        generated, created = generate_telemetry(
            db,
            "scanning_failure",
        )

        assert generated == 4
        assert created == 1

        incidents = db.scalars(select(Incident)).all()
        events = db.scalars(select(TelemetryEvent)).all()

        assert len(incidents) == 1
        assert len(events) == 4

        incident = incidents[0]
        bengaluru = db.scalar(
            select(Hub).where(Hub.hub_code == "BLR01")
        )

        assert incident.hub_id == bengaluru.id
        assert incident.severity == "critical"
        assert incident.status == "open"

        anomalous_events = [
            event for event in events if event.is_anomaly
        ]

        assert len(anomalous_events) == 1
        assert anomalous_events[0].hub_id == bengaluru.id
    finally:
        db.close()


def test_repeated_scanning_failure_does_not_duplicate_incident():
    db = create_test_session()

    try:
        seed_test_hubs(db)

        first_generated, first_created = generate_telemetry(
            db,
            "scanning_failure",
        )
        second_generated, second_created = generate_telemetry(
            db,
            "scanning_failure",
        )

        incidents = db.scalars(select(Incident)).all()
        events = db.scalars(select(TelemetryEvent)).all()

        assert first_generated == 4
        assert first_created == 1
        assert second_generated == 4
        assert second_created == 0

        assert len(incidents) == 1
        assert len(events) == 8
    finally:
        db.close()


def test_repeated_investigations_preserve_history():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        first = run_investigation(
            db,
            incident,
            method="standard",
        )

        second = run_investigation(
            db,
            incident,
            method="standard",
        )

        reports = db.scalars(
            select(Investigation).where(
                Investigation.incident_id == incident.id
            ).order_by(Investigation.id)
        ).all()

        assert first.id != second.id
        assert len(reports) == 2

        assert reports[0].id == first.id
        assert reports[1].id == second.id

        assert first.incident_id == incident.id
        assert second.incident_id == incident.id

        assert first.method == "standard"
        assert second.method == "standard"

        assert first.status == "completed"
        assert second.status == "completed"
    finally:
        db.close()


def test_investigation_uses_latest_incident_telemetry():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        first_event_id = incident.latest_event_id
        assert first_event_id is not None

        first = run_investigation(db, incident)

        assert first.telemetry_event_id == first_event_id

        # Generate another telemetry batch for the same incident.
        generated, created = generate_telemetry(
            db,
            "scanning_failure",
        )

        assert generated == 4
        assert created == 0

        db.refresh(incident)

        second_event_id = incident.latest_event_id

        assert second_event_id is not None
        assert second_event_id != first_event_id

        second = run_investigation(db, incident)

        assert second.telemetry_event_id == second_event_id
        assert second.telemetry_event_id != first.telemetry_event_id

        # Both reports must remain available.
        report_count = db.scalar(
            select(func.count(Investigation.id)).where(
                Investigation.incident_id == incident.id
            )
        )

        assert report_count == 2
    finally:
        db.close()


def test_ai_method_is_recorded_separately():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        investigation = run_investigation(
            db,
            incident,
            method="ai",
        )

        assert investigation.method == "ai"
        assert investigation.telemetry_event_id == incident.latest_event_id
        assert investigation.status == "completed"

    finally:
        db.close()


def test_invalid_investigation_method_raises_error():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        try:
            run_investigation(
                db,
                incident,
                method="unknown",
            )
            assert False, "Expected ValueError was not raised."
        except ValueError as error:
            assert "method" in str(error).lower()

        count = db.scalar(
            select(func.count(Investigation.id))
        )

        assert count == 0
    finally:
        db.close()


def test_investigation_without_telemetry_raises_error():
    db = create_test_session()

    try:
        seed_test_hubs(db)

        bengaluru = db.scalar(
            select(Hub).where(Hub.hub_code == "BLR01")
        )

        incident = Incident(
            incident_key="TEST-NO-TELEMETRY",
            hub_id=bengaluru.id,
            title="Test incident without telemetry",
            summary="Test incident for missing telemetry handling.",
        )

        db.add(incident)
        db.commit()
        db.refresh(incident)

        try:
            run_investigation(db, incident)
            assert False, "Expected ValueError was not raised."
        except ValueError as error:
            assert "No anomalous telemetry events are available for this incident." in str(error)

        count = db.scalar(
            select(func.count(Investigation.id))
        )
        assert count == 0
    finally:
        db.close()


def test_investigation_persists_evidence_and_hypotheses():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        investigation = run_investigation(db, incident)

        evidence = db.scalars(
            select(EvidenceRecord).where(
                EvidenceRecord.investigation_id == investigation.id
            )
        ).all()

        hypotheses = db.scalars(
            select(Hypothesis).where(
                Hypothesis.investigation_id == investigation.id
            )
        ).all()

        assert investigation.status == "completed"
        assert investigation.confidence > 0
        assert investigation.telemetry_event_id == incident.latest_event_id
        assert investigation.method == "standard"

        assert len(evidence) >= 3
        assert len(hypotheses) == 3

        assert any(
            item.evidence_type == "scan_success_rate"
            for item in evidence
        )

        assert any(
            item.is_supported for item in hypotheses
        )

        assert all(
            item.investigation_id == investigation.id
            for item in evidence
        )

        assert all(
            item.investigation_id == investigation.id
            for item in hypotheses
        )
    finally:
        db.close()

def test_ai_investigation_rolls_back_after_ollama_failure():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        # Create the AI investigation without committing it.
        investigation = run_investigation(
            db,
            incident,
            method="ai",
            commit=False,
        )

        investigation_id = investigation.id

        # Verify that the pending report and related records exist
        # inside the current transaction.
        assert db.get(Investigation, investigation_id) is not None

        pending_evidence = db.scalar(
            select(func.count(EvidenceRecord.id)).where(
                EvidenceRecord.investigation_id == investigation_id
            )
        )

        pending_hypotheses = db.scalar(
            select(func.count(Hypothesis.id)).where(
                Hypothesis.investigation_id == investigation_id
            )
        )

        assert pending_evidence >= 3
        assert pending_hypotheses == 3

        # Simulate the failure handled by the API route.
        try:
            raise RuntimeError("Simulated Ollama connection failure.")
        except RuntimeError:
            db.rollback()

        # Verify that the incomplete report and its related records
        # were not persisted.
        persisted_investigation = db.get(
            Investigation,
            investigation_id,
        )

        assert persisted_investigation is None

        evidence_count = db.scalar(
            select(func.count(EvidenceRecord.id)).where(
                EvidenceRecord.investigation_id == investigation_id
            )
        )

        hypothesis_count = db.scalar(
            select(func.count(Hypothesis.id)).where(
                Hypothesis.investigation_id == investigation_id
            )
        )

        assert evidence_count == 0
        assert hypothesis_count == 0

    finally:
        db.close()
