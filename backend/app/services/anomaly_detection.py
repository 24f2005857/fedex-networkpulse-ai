
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Hub, Incident, TelemetryEvent


SCAN_SUCCESS_THRESHOLD = 90.0
PROCESSING_RATE_THRESHOLD = 800.0
BACKLOG_THRESHOLD = 300


def detect_anomaly(event: TelemetryEvent) -> bool:
    return (
        event.scan_success_rate < SCAN_SUCCESS_THRESHOLD
        and event.processing_rate < PROCESSING_RATE_THRESHOLD
        and event.backlog > BACKLOG_THRESHOLD
    )


def evaluate_telemetry(
    db: Session,
    hub: Hub,
    event: TelemetryEvent,
) -> Incident | None:

    if not detect_anomaly(event):
        return None

    event.is_anomaly = True

    incident_key = f"SCANNING_FAILURE:{hub.hub_code}"

    incident = db.scalar(
        select(Incident).where(
            Incident.incident_key == incident_key
        )
    )

    summary = (
        f"Abnormal scanning performance detected at {hub.name}. "
        f"Scan success rate is {event.scan_success_rate}%, "
        f"processing rate is {event.processing_rate} parcels/hour, "
        f"and backlog is {event.backlog} parcels. "
        "All three indicators crossed the configured thresholds."
    )

    if incident is None:
        incident = Incident(
            incident_key=incident_key,
            hub_id=hub.id,
            latest_event_id=event.id,
            title=f"Scanning Failure at {hub.city}",
            summary=summary,
            severity="critical",
            status="open",
        )
        db.add(incident)
    elif incident.status != "resolved":
        incident.latest_event_id = event.id
        incident.summary = summary
        incident.updated_at = datetime.now(timezone.utc)

    db.flush()

    return incident
