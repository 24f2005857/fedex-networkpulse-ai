
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int | None
    evidence_type: str
    description: str
    observed_value: str
    created_at: datetime


class HypothesisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    confidence: float = Field(ge=0, le=1)
    is_supported: bool
    rationale: str


class InvestigationResponse(BaseModel):
    id: int
    incident_id: int
    telemetry_event_id: int | None
    method: str
    status: str
    diagnosis: str
    confidence: float = Field(ge=0, le=1)
    created_at: datetime
    evidence: list[EvidenceResponse]
    hypotheses: list[HypothesisResponse]
