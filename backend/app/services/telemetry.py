
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Hub, Incident, TelemetryEvent
from app.services.anomaly_detection import evaluate_telemetry


NORMAL_READINGS = {
    "scan_success_rate": 98.6,
    "processing_rate": 1250.0,
    "backlog": 120,
}

SCANNING_FAILURE_READING = {
    "scan_success_rate": 72.4,
    "processing_rate": 640.0,
    "backlog": 420,
}


def generate_telemetry(
    db: Session,
    scenario_name: str,
) -> tuple[int, int]:

    hubs = db.scalars(
        select(Hub).order_by(Hub.id)
    ).all()

    generated_events = 0
    incidents_created = 0

    for hub in hubs:
        reading = dict(NORMAL_READINGS)

        if (
            scenario_name == "scanning_failure"
            and hub.hub_code == "BLR01"
        ):
            reading = dict(SCANNING_FAILURE_READING)

        event = TelemetryEvent(
            hub_id=hub.id,
            scan_success_rate=reading["scan_success_rate"],
            processing_rate=reading["processing_rate"],
            backlog=reading["backlog"],
            is_anomaly=False,
        )

        db.add(event)
        db.flush()

        generated_events += 1

        incident_key = f"SCANNING_FAILURE:{hub.hub_code}"

        previous_incident = db.scalar(
            select(Incident).where(
                Incident.incident_key == incident_key
            )
        )

        incident = evaluate_telemetry(db, hub, event)

        if incident is not None and previous_incident is None:
            incidents_created += 1

    db.commit()

    return generated_events, incidents_created
