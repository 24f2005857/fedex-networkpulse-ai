
from datetime import datetime

from pydantic import BaseModel


class IncidentResponse(BaseModel):
    id: int
    hub_code: str
    title: str
    summary: str
    severity: str
    status: str
    detected_at: datetime
    updated_at: datetime


class IncidentDetailResponse(IncidentResponse):
    latest_event_id: int | None
