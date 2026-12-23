
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models import Hub, Incident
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

    return engine, TestSession()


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


def test_graph_endpoint_returns_investigation_evidence_graph():
    engine, db = create_test_session()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    try:
        seed_test_hubs(db)
        generate_telemetry(db, "scanning_failure")

        incident = db.scalar(select(Incident))
        assert incident is not None

        investigation = run_investigation(
            db,
            incident,
            method="standard",
        )

        investigation_id = investigation.id

        with TestClient(app) as client:
            response = client.get(
                f"/api/investigations/{investigation_id}/graph"
            )

        assert response.status_code == 200

        payload = response.json()

        assert payload["investigation_id"] == investigation_id
        assert payload["investigation_method"] == "standard"

        assert isinstance(payload["nodes"], list)
        assert isinstance(payload["edges"], list)
        assert isinstance(payload["summary"], dict)

        node_types = {
            node["type"]
            for node in payload["nodes"]
        }

        assert "telemetry_event" in node_types
        assert "incident" in node_types
        assert "telemetry_metric" in node_types
        assert "hypothesis" in node_types

        assert payload["summary"]["node_count"] == len(
            payload["nodes"]
        )
        assert payload["summary"]["edge_count"] == len(
            payload["edges"]
        )

        assert payload["causation_confirmed"] is False

    finally:
        app.dependency_overrides.clear()
        db.close()
        engine.dispose()


def test_graph_endpoint_returns_404_for_unknown_investigation():
    engine, db = create_test_session()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.get(
                "/api/investigations/999999/graph"
            )

        assert response.status_code == 404

    finally:
        app.dependency_overrides.clear()
        db.close()
        engine.dispose()
