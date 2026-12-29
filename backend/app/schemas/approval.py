from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class ApprovalSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class ApprovalEvidenceResponse(ApprovalSchema):
    metric: str
    observed_value: str
    threshold: str
    breached: bool
    evidence_record_id: int | None = None


class ApprovalRecommendationResponse(ApprovalSchema):
    title: str
    description: str
    steps: list[str] = Field(default_factory=list)


class ApprovalRiskResponse(ApprovalSchema):
    level: Literal["low", "medium", "high"]
    description: str
    factors: list[str] = Field(default_factory=list)


class ApprovalImpactResponse(ApprovalSchema):
    description: str
    affected_areas: list[str] = Field(default_factory=list)
    expected_benefits: list[str] = Field(default_factory=list)


class ApprovalHistoryResponse(ApprovalSchema):
    id: str
    decision: Literal["approved", "rejected", "changes_requested"]
    reviewer: str
    comment: str
    timestamp: datetime


class ApprovalPackageResponse(ApprovalSchema):
    id: str
    incident_id: int
    investigation_id: int
    title: str
    hub_code: str
    method: Literal["standard", "ai"]
    status: Literal[
        "pending",
        "approved",
        "rejected",
        "changes_requested",
    ]
    created_at: datetime
    diagnosis: str
    primary_hypothesis: str
    evidence_score: float = Field(ge=0, le=1)
    evidence: list[ApprovalEvidenceResponse] = Field(default_factory=list)
    recommendation: ApprovalRecommendationResponse
    risk: ApprovalRiskResponse
    impact: ApprovalImpactResponse
    validation_plan: list[str] = Field(default_factory=list)
    rollback_plan: list[str] = Field(default_factory=list)
    approval_history: list[ApprovalHistoryResponse] = Field(
        default_factory=list
    )
    requires_human_approval: Literal[True] = True
    execution_enabled: Literal[False] = False


class ApprovalPackageCreateRequest(ApprovalSchema):
    investigation_id: int | None = Field(default=None, gt=0)


class ApprovalDecisionRequest(ApprovalSchema):
    decision: Literal[
        "approved",
        "rejected",
        "changes_requested",
    ]
    reviewer: str = Field(min_length=1, max_length=150)
    comment: str = Field(min_length=1, max_length=2000)


class ApprovalDecisionResponse(ApprovalSchema):
    id: str
    package_id: str
    decision: Literal[
        "approved",
        "rejected",
        "changes_requested",
    ]
    reviewer: str
    comment: str
    timestamp: datetime
    package_status: Literal[
        "approved",
        "rejected",
        "changes_requested",
    ]
