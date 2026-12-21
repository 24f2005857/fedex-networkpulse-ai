
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import TelemetryEvent
from app.schemas.telemetry import TelemetryResponse


router = APIRouter(prefix="/events", tags=["Telemetry"])


@router.get("", response_model=list[TelemetryResponse])
def get_events(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    statement = (
        select(TelemetryEvent)
        .order_by(TelemetryEvent.timestamp.desc())
        .limit(limit)
    )

    return db.scalars(statement).all()
