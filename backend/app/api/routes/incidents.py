
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Hub, Incident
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
