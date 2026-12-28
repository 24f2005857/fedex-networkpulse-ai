
from types import SimpleNamespace

from fastapi.testclient import TestClient
from sqlalchemy import select, create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models import (
    ApprovalPackage,
    ApprovalDecisionRecord,
    Hub,
    Incident,
)
from app.services.telemetry import generate_telemetry
from app.services.investigation import run_investigation
from app.services.approval import _build_evidence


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
    return engine, TestSession()


def seed_test_hub(db):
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


def prepare_investigation(db):
    seed_test_hub(db)
    generate_telemetry(db, "scanning_failure")

    incident = db.scalar(select(Incident))
    assert incident is not None

    investigation = run_investigation(
        db,
        incident,
        method="standard",
    )
    return incident, investigation


def test_approval_package_decision_history_and_exports():
    engine, db = create_test_session()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        incident, investigation = prepare_investigation(db)

        with TestClient(app) as client:
            create_response = client.post(
                f"/api/incidents/{incident.id}/approval-packages",
                json={"investigation_id": investigation.id},
            )

            assert create_response.status_code == 200
            package = create_response.json()
            package_id = package["id"]

            assert package["status"] == "pending"
            assert package["requiresHumanApproval"] is True
            assert package["executionEnabled"] is False
            assert package["incidentId"] == incident.id
            assert package["investigationId"] == investigation.id
            assert isinstance(package["evidence"], list)
            assert isinstance(package["recommendation"]["steps"], list)

            assert 0 <= package["evidenceScore"] <= 1

            # Verify all three telemetry metrics and their thresholds.
            evidence_by_metric = {
                item["metric"]: item
                for item in package["evidence"]
            }

            assert set(evidence_by_metric) >= {
                "scan_success_rate",
                "processing_rate",
                "backlog",
            }

            expected_evidence = {
                "scan_success_rate": ("72.40%", "90 %"),
                "processing_rate": (
                    "640.00 parcels/hour",
                    "800 parcels/hour",
                ),
                "backlog": ("420 parcels", "300 parcels"),
            }

            for metric, (observed, threshold) in expected_evidence.items():
                item = evidence_by_metric[metric]
                assert item["observedValue"] == observed
                assert item["threshold"] == threshold
                assert item["breached"] is True
                assert item["evidenceRecordId"] is not None

            get_response = client.get(
                f"/api/approval-packages/{package_id}"
            )
            assert get_response.status_code == 200
            assert get_response.json()["id"] == package_id
            assert get_response.json()["executionEnabled"] is False

            list_response = client.get(
                f"/api/incidents/{incident.id}/approval-packages"
            )
            assert list_response.status_code == 200
            assert len(list_response.json()) == 1

            decision_response = client.post(
                f"/api/approval-packages/{package_id}/decisions",
                json={
                    "decision": "changes_requested",
                    "reviewer": "Test Reviewer",
                    "comment": "Please provide additional validation evidence.",
                },
            )

            assert decision_response.status_code == 200
            assert decision_response.json()["packageStatus"] == (
                "changes_requested"
            )

            # A decision must never enable remediation execution.
            updated_package = client.get(
                f"/api/approval-packages/{package_id}"
            )
            assert updated_package.status_code == 200
            assert updated_package.json()["executionEnabled"] is False
            assert updated_package.json()["requiresHumanApproval"] is True

            history_response = client.get(
                f"/api/approval-packages/{package_id}/history"
            )
            assert history_response.status_code == 200
            assert len(history_response.json()) == 1
            assert history_response.json()[0]["decision"] == (
                "changes_requested"
            )

            json_export = client.get(
                f"/api/approval-packages/{package_id}/export",
                params={"format": "json"},
            )
            assert json_export.status_code == 200
            assert json_export.json()["executionEnabled"] is False

            text_export = client.get(
                f"/api/approval-packages/{package_id}/export",
                params={"format": "text"},
            )
            assert text_export.status_code == 200
            assert "SAFETY AND LIMITATIONS" in text_export.text
            assert "Remediation execution is disabled." in text_export.text

        stored_package = db.get(ApprovalPackage, package_id)
        assert stored_package is not None
        assert stored_package.status == "changes_requested"
        assert stored_package.execution_enabled is False
        assert stored_package.requires_human_approval is True

        decisions = (
            db.query(ApprovalDecisionRecord)
            .filter(
                ApprovalDecisionRecord.package_id == package_id
            )
            .all()
        )
        assert len(decisions) == 1

    finally:
        app.dependency_overrides.clear()
        db.close()
        engine.dispose()


def test_final_decision_cannot_be_changed():
    engine, db = create_test_session()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        incident, investigation = prepare_investigation(db)

        with TestClient(app) as client:
            create_response = client.post(
                f"/api/incidents/{incident.id}/approval-packages",
                json={"investigation_id": investigation.id},
            )
            assert create_response.status_code == 200

            package_id = create_response.json()["id"]

            first_decision = client.post(
                f"/api/approval-packages/{package_id}/decisions",
                json={
                    "decision": "approved",
                    "reviewer": "Test Reviewer",
                    "comment": "Reviewed and approved for tracking.",
                },
            )
            assert first_decision.status_code == 200

            # Approval is a recorded human decision, not execution permission.
            approved_package = client.get(
                f"/api/approval-packages/{package_id}"
            )
            assert approved_package.status_code == 200
            assert approved_package.json()["status"] == "approved"
            assert approved_package.json()["requiresHumanApproval"] is True
            assert approved_package.json()["executionEnabled"] is False

            second_decision = client.post(
                f"/api/approval-packages/{package_id}/decisions",
                json={
                    "decision": "rejected",
                    "reviewer": "Another Reviewer",
                    "comment": "Attempt to change final decision.",
                },
            )
            assert second_decision.status_code == 409

            history = client.get(
                f"/api/approval-packages/{package_id}/history"
            )
            assert history.status_code == 200
            assert len(history.json()) == 1

        stored_package = db.get(ApprovalPackage, package_id)
        assert stored_package is not None
        assert stored_package.status == "approved"
        assert stored_package.execution_enabled is False

    finally:
        app.dependency_overrides.clear()
        db.close()
        engine.dispose()


def test_unknown_package_returns_404():
    engine, db = create_test_session()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.get(
                "/api/approval-packages/unknown-package"
            )
        assert response.status_code == 404

    finally:
        app.dependency_overrides.clear()
        db.close()
        engine.dispose()

def test_unknown_evidence_type_is_not_marked_as_breached():
    unknown_record = SimpleNamespace(
        id=999,
        evidence_type="unrecognised_metric",
        description="Unknown telemetry measurement.",
        observed_value="9999",
    )

    evidence = _build_evidence([unknown_record])

    assert len(evidence) == 1
    assert evidence[0]["metric"] == "unrecognised_metric"
    assert evidence[0]["threshold"] == "No configured threshold"
    assert evidence[0]["breached"] is False