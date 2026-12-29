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


class InvestigationAuditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    investigation_id: int
    event_type: str
    details: dict
    created_at: datetime


class InvestigationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    telemetry_event_id: int | None
    method: str
    status: str

    diagnosis: str
    llm_explanation: str | None = None

    confidence: float = Field(ge=0, le=1)

    diagnosis_source: str = "deterministic"
    llm_status: str = "not_used"
    llm_model: str | None = None

    created_at: datetime
    evidence: list[EvidenceResponse]
    hypotheses: list[HypothesisResponse]
    audit_trail: list[InvestigationAuditResponse] = Field(
        default_factory=list
    )