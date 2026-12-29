from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AnomalyEventRecord,
    Hub,
)


router = APIRouter(
    prefix="/anomaly-events",
    tags=["Anomaly History"],
)


def serialize_anomaly_event(
    record: AnomalyEventRecord,
    hub: Hub,
) -> dict:
    return {
        "id": record.id,
        "hub_id": record.hub_id,
        "hub_code": hub.hub_code,
        "telemetry_event_id": record.telemetry_event_id,
        "incident_id": record.incident_id,
        "event_type": record.event_type,
        "category": record.category,
        "category_label": record.category_label,
        "severity": record.severity,
        "breached_metrics": record.breached_metrics,
        "metric_values": record.metric_values,
        "summary": record.summary,
        "created_at": record.created_at,
    }


@router.get("")
def get_anomaly_events(
    hub_id: int | None = Query(default=None, gt=0),
    incident_id: int | None = Query(default=None, gt=0),
    event_type: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    statement = (
        select(AnomalyEventRecord, Hub)
        .join(
            Hub,
            AnomalyEventRecord.hub_id == Hub.id,
        )
    )

    if hub_id is not None:
        statement = statement.where(
            AnomalyEventRecord.hub_id == hub_id
        )

    if incident_id is not None:
        statement = statement.where(
            AnomalyEventRecord.incident_id == incident_id
        )

    if event_type is not None:
        statement = statement.where(
            AnomalyEventRecord.event_type == event_type
        )

    statement = (
        statement
        .order_by(
            AnomalyEventRecord.created_at.desc(),
            AnomalyEventRecord.id.desc(),
        )
        .offset(offset)
        .limit(limit)
    )

    rows = db.execute(statement).all()

    return [
        serialize_anomaly_event(record, hub)
        for record, hub in rows
    ]