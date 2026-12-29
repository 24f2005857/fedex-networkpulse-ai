from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Hub,
    Incident,
    AnomalyEventRecord,
)
from app.schemas.incident import (
    IncidentResponse,
    IncidentDetailResponse,
)


router = APIRouter(prefix="/incidents", tags=["Incidents"])


def serialize_incident(incident: Incident, hub: Hub) -> dict:
    return {
        "id": incident.id,
        "hub_code": hub.hub_code,
        "title": incident.title,
        "summary": incident.summary,
        "severity": incident.severity,
        "status": incident.status,
        "detected_at": incident.detected_at,
        "updated_at": incident.updated_at,
        "latest_event_id": incident.latest_event_id,
    }


@router.get("", response_model=list[IncidentResponse])
def get_incidents(db: Session = Depends(get_db)):
    statement = (
        select(Incident, Hub)
        .join(Hub, Incident.hub_id == Hub.id)
        .order_by(Incident.detected_at.desc())
    )

    rows = db.execute(statement).all()

    return [
        serialize_incident(incident, hub)
        for incident, hub in rows
    ]


@router.get("/{incident_id}", response_model=IncidentDetailResponse)
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    statement = (
        select(Incident, Hub)
        .join(Hub, Incident.hub_id == Hub.id)
        .where(Incident.id == incident_id)
    )

    result = db.execute(statement).first()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found",
        )

    incident, hub = result

    return serialize_incident(incident, hub)


@router.post("/{incident_id}/resolve")
def resolve_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found",
        )

    if incident.status == "resolved":
        raise HTTPException(
            status_code=409,
            detail="Incident is already resolved.",
        )

    incident.status = "resolved"
    incident.updated_at = datetime.now(timezone.utc)

    record = AnomalyEventRecord(
        hub_id=incident.hub_id,
        telemetry_event_id=incident.latest_event_id,
        incident_id=incident.id,
        event_type="incident_resolved",
        category=None,
        category_label=None,
        severity=incident.severity,
        breached_metrics=[],
        metric_values={},
        summary=(
            f"Incident {incident.id} was marked as resolved. "
            "This records a human status decision; it does not "
            "verify that an operational remediation was executed."
        ),
    )

    db.add(record)
    db.commit()
    db.refresh(incident)
    db.refresh(record)

    return {
        "incident_id": incident.id,
        "status": incident.status,
        "resolved_at": record.created_at,
        "history_event_id": record.id,
        "message": "Incident marked as resolved.",
    }