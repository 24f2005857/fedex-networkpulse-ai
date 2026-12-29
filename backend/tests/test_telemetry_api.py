
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models import Hub, Incident, TelemetryEvent


def create_test_database():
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

    db = TestSession()

    db.add(
        Hub(
            hub_code="TEST01",
            name="Test Distribution Hub",
            city="Chennai",
            state="Tamil Nadu",
        )
    )
    db.commit()

    hub = db.scalar(
        select(Hub).where(Hub.hub_code == "TEST01")
    )

    return engine, db, hub


def test_normal_telemetry_ingestion():
    engine, db, hub = create_test_database()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.post(
                f"/api/hubs/{hub.id}/telemetry",
                json={
                    "scan_success_rate": 98.6,
                    "processing_rate": 1250,
                    "backlog": 120,
                },
            )

        assert response.status_code == 200

        result = response.json()

        assert result["anomaly_detected"] is False
        assert result["incident_created"] is False
        assert result["incident_id"] is None
        assert result["event"]["hub_id"] == hub.id
        assert result["event"]["is_anomaly"] is False

        events = db.scalars(
            select(TelemetryEvent)
        ).all()

        incidents = db.scalars(
            select(Incident)
        ).all()

        assert len(events) == 1
        assert len(incidents) == 0

    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        engine.dispose()


def test_anomalous_telemetry_creates_incident():
    engine, db, hub = create_test_database()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.post(
                f"/api/hubs/{hub.id}/telemetry",
                json={
                    "scan_success_rate": 72.4,
                    "processing_rate": 640,
                    "backlog": 420,
                },
            )

        assert response.status_code == 200

        result = response.json()

        assert result["anomaly_detected"] is True
        assert result["incident_created"] is True
        assert result["incident_id"] is not None
        assert result["event"]["is_anomaly"] is True

        incident = db.get(
            Incident,
            result["incident_id"],
        )

        assert incident is not None
        assert incident.hub_id == hub.id
        assert incident.severity == "critical"
        assert incident.status == "open"

    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        engine.dispose()


def test_repeated_anomalous_telemetry_does_not_duplicate_incident():
    engine, db, hub = create_test_database()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    payload = {
        "scan_success_rate": 72.4,
        "processing_rate": 640,
        "backlog": 420,
    }

    try:
        with TestClient(app) as client:
            first = client.post(
                f"/api/hubs/{hub.id}/telemetry",
                json=payload,
            )

            second = client.post(
                f"/api/hubs/{hub.id}/telemetry",
                json=payload,
            )

        assert first.status_code == 200
        assert second.status_code == 200

        assert first.json()["incident_created"] is True
        assert second.json()["incident_created"] is False

        events = db.scalars(
            select(TelemetryEvent)
        ).all()

        incidents = db.scalars(
            select(Incident)
        ).all()

        assert len(events) == 2
        assert len(incidents) == 1

    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        engine.dispose()


def test_ingestion_rejects_unknown_hub():
    engine, db, hub = create_test_database()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/hubs/99999/telemetry",
                json={
                    "scan_success_rate": 98.6,
                    "processing_rate": 1250,
                    "backlog": 120,
                },
            )

        assert response.status_code == 404

        assert db.scalars(
            select(TelemetryEvent)
        ).all() == []

    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        engine.dispose()


def test_ingestion_rejects_invalid_telemetry():
    engine, db, hub = create_test_database()

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.post(
                f"/api/hubs/{hub.id}/telemetry",
                json={
                    "scan_success_rate": 120,
                    "processing_rate": 1250,
                    "backlog": 120,
                },
            )

        assert response.status_code == 422

        assert db.scalars(
            select(TelemetryEvent)
        ).all() == []

    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        engine.dispose()