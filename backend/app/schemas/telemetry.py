
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class TelemetryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hub_id: int
    scan_success_rate: float
    processing_rate: float
    backlog: int
    timestamp: datetime
    is_anomaly: bool


class TelemetryReading(BaseModel):
    scan_success_rate: float = Field(ge=0, le=100)
    processing_rate: float = Field(ge=0)
    backlog: int = Field(ge=0)


class TelemetryIngestionResponse(BaseModel):
    event: TelemetryResponse
    anomaly_detected: bool
    incident_created: bool
    incident_id: int | None
    message: str
