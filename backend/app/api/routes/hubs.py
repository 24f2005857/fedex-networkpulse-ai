from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Hub, Incident, TelemetryEvent
from app.schemas.hub import HubResponse
from app.schemas.telemetry import (
    TelemetryIngestionResponse,
    TelemetryReading,
)
from app.services.anomaly_detection import evaluate_telemetry

router = APIRouter(prefix="/hubs", tags=["Hubs"])

@router.get("", response_model=list[HubResponse])
def get_hubs(db: Session = Depends(get_db)):
    statement = select(Hub).order_by(Hub.id)
    return db.scalars(statement).all()

@router.post(
    "/{hub_id}/telemetry",
    response_model=TelemetryIngestionResponse,
)
def ingest_telemetry(
    hub_id: int,
    reading: TelemetryReading,
    db: Session = Depends(get_db),
):
    hub = db.get(Hub, hub_id)

    if hub is None:
        raise HTTPException(
            status_code=404,
            detail="Hub not found.",
        )

    event = TelemetryEvent(
        hub_id=hub.id,
        scan_success_rate=reading.scan_success_rate,
        processing_rate=reading.processing_rate,
        backlog=reading.backlog,
        is_anomaly=False,
    )

    db.add(event)
    db.flush()

    previous_incident_ids = set(
        db.scalars(
            select(Incident.id).where(
                Incident.hub_id == hub.id
            )
        ).all()
    )

    incident = evaluate_telemetry(db, hub, event)

    incident_created = (
        incident is not None
        and incident.id not in previous_incident_ids
    )

    db.commit()
    db.refresh(event)

    if incident is not None:
        db.refresh(incident)

    if incident is None:
        message = "Telemetry recorded. No anomaly detected."
    elif incident_created:
        message = "Telemetry recorded. A new incident was created."
    else:
        message = (
            "Telemetry recorded. Existing incident was updated "
            "or retained."
        )

    return TelemetryIngestionResponse(
        event=event,
        anomaly_detected=event.is_anomaly,
        incident_created=incident_created,
        incident_id=incident.id if incident else None,
        message=message,
    )