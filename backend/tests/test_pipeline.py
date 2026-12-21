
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


def test_repeated_investigation_does_not_create_duplicates():
    db = create_test_session()

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        first = run_investigation(db, incident)
        second = run_investigation(db, incident)

        count = db.scalar(
            select(func.count(Investigation.id))
        )

        assert first.id == second.id
        assert count == 1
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
            assert "No telemetry events" in str(error)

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
        assert len(evidence) >= 3
        assert len(hypotheses) == 3

        assert any(
            item.evidence_type == "scan_success_rate"
            for item in evidence
        )

        assert any(
            item.is_supported for item in hypotheses
        )
    finally:
        db.close()
