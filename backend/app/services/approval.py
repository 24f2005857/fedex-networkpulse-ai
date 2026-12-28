
import re
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models import (
    ApprovalPackage,
    ApprovalDecisionRecord,
    Incident,
    Investigation,
    EvidenceRecord,
    Hypothesis,
    Hub,
)
from app.services.causal_graph import METRIC_DEFINITIONS


def _numeric_value(value: object) -> float | None:
    """Extract a numeric observation without assuming its unit."""
    if value is None:
        return None

    if isinstance(value, (int, float)):
        return float(value)

    match = re.search(r"-?\d+(?:\.\d+)?", str(value).replace(",", ""))
    if not match:
        return None

    try:
        return float(match.group())
    except ValueError:
        return None


def _build_evidence(records: list[EvidenceRecord]) -> list[dict]:
    """Map evidence using exact evidence types and shared metric definitions."""
    result = []

    for record in records:
        metric_key = record.evidence_type
        definition = METRIC_DEFINITIONS.get(metric_key)

        observed_number = _numeric_value(record.observed_value)

        if definition is None:
            threshold = "No configured threshold"
            breached = False
        else:
            threshold_value = float(definition["threshold"])
            unit = definition["unit"]
            threshold = f"{threshold_value:g} {unit}"

            direction = definition["direction"]

            if observed_number is None:
                breached = False
            elif direction == "below":
                breached = observed_number < threshold_value
            elif direction == "above":
                breached = observed_number > threshold_value
            else:
                breached = False

        result.append({
            "metric": record.evidence_type,
            "observedValue": record.observed_value,
            "threshold": threshold,
            "breached": breached,
            "evidenceRecordId": record.id,
        })

    return result


def _recommendation_for(hypothesis_name: str) -> dict:
    name = hypothesis_name.lower()

    if "scanning" in name or "scan" in name:
        return {
            "title": "Review scanning-system health",
            "description": (
                "Investigate the scanning workflow and its supporting "
                "equipment before considering any operational change. "
                "The available evidence supports this as a hypothesis, "
                "not a confirmed physical cause."
            ),
            "steps": [
                "Have an authorised operations engineer inspect scanner "
                "health and connectivity.",
                "Compare affected scanning stations with historical "
                "baseline observations.",
                "Review scanner error logs and recent maintenance records.",
                "Document findings and obtain a separate human decision "
                "before any operational change.",
            ],
        }

    if "processing" in name or "capacity" in name:
        return {
            "title": "Review processing capacity",
            "description": (
                "Assess processing throughput and capacity constraints "
                "using operational records. The hypothesis is not a "
                "confirmed root cause."
            ),
            "steps": [
                "Review processing-rate trends against the hub baseline.",
                "Inspect equipment availability and processing queues.",
                "Check staffing and shift records for relevant periods.",
                "Document findings for authorised human review.",
            ],
        }

    if "backlog" in name or "congestion" in name:
        return {
            "title": "Review parcel backlog conditions",
            "description": (
                "Investigate backlog accumulation and parcel flow "
                "dependencies. This recommendation does not establish "
                "the physical cause of the backlog."
            ),
            "steps": [
                "Review backlog trends and parcel arrival patterns.",
                "Inspect queue ageing and downstream processing records.",
                "Check for dependencies between sorting and dispatch.",
                "Document findings for authorised human review.",
            ],
        }

    return {
        "title": "Collect additional diagnostic evidence",
        "description": (
            "The available evidence does not support a sufficiently "
            "specific remediation recommendation. Gather additional "
            "operational evidence before proposing changes."
        ),
        "steps": [
            "Review the investigation evidence and its timestamps.",
            "Collect relevant logs and historical baseline observations.",
            "Identify missing evidence and unresolved hypotheses.",
            "Submit an updated assessment for human review.",
        ],
    }


def _risk_for(severity: str, hypotheses: list[Hypothesis]) -> dict:
    normalized = (severity or "medium").lower()

    if normalized in {"critical", "high"}:
        level = "high"
    elif normalized == "low":
        level = "low"
    else:
        level = "medium"

    factors = [
        f"Incident severity is recorded as {normalized}.",
        "Recommendations are advisory and have not been operationally validated.",
        "Hypothesis scores are heuristic and are not calibrated probabilities.",
    ]

    if not any(item.is_supported for item in hypotheses):
        factors.append(
            "No hypothesis is marked as supported by the investigation."
        )

    return {
        "level": level,
        "description": (
            "Risk classification is based on the recorded incident "
            "severity and investigation limitations. It is not a "
            "validated operational risk prediction."
        ),
        "factors": factors,
    }


def _impact_for(hub_code: str, evidence: list[dict]) -> dict:
    affected = [f"Hub {hub_code}"]

    for item in evidence:
        if item["breached"]:
            affected.append(item["metric"])

    return {
        "description": (
            "Potential impact is limited to the hub and metrics "
            "represented in the selected investigation. No quantified "
            "business impact is inferred from the available evidence."
        ),
        "affectedAreas": list(dict.fromkeys(affected)),
        "expectedBenefits": [
            "A structured review of the identified operational signals.",
            "Clearer documentation of evidence and outstanding uncertainty.",
            "A traceable human decision before any operational change.",
        ],
    }


def generate_approval_package(
    db: Session,
    incident_id: int,
    investigation_id: int | None = None,
) -> ApprovalPackage:
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise LookupError("Incident not found.")

    if investigation_id is None:
        investigation = (
            db.query(Investigation)
            .filter(Investigation.incident_id == incident_id)
            .order_by(Investigation.created_at.desc())
            .first()
        )
    else:
        investigation = db.get(Investigation, investigation_id)

        if (
            investigation is not None
            and investigation.incident_id != incident_id
        ):
            raise ValueError(
                "The selected investigation does not belong to this incident."
            )

    if investigation is None:
        raise LookupError(
            "No investigation is available for this incident."
        )

    evidence_records = (
        db.query(EvidenceRecord)
        .filter(
            EvidenceRecord.investigation_id == investigation.id
        )
        .order_by(EvidenceRecord.id.asc())
        .all()
    )

    hypotheses = (
        db.query(Hypothesis)
        .filter(Hypothesis.investigation_id == investigation.id)
        .order_by(Hypothesis.confidence.desc())
        .all()
    )

    hub = db.get(Hub, incident.hub_id)
    hub_code = hub.hub_code if hub else f"HUB-{incident.hub_id}"

    supported = [item for item in hypotheses if item.is_supported]
    primary = supported[0] if supported else (
        hypotheses[0] if hypotheses else None
    )

    primary_name = (
        primary.name if primary else "Insufficient evidence"
    )

    evidence = _build_evidence(evidence_records)
    recommendation = _recommendation_for(primary_name)
    risk = _risk_for(incident.severity, hypotheses)
    impact = _impact_for(hub_code, evidence)

    diagnosis = investigation.diagnosis or (
        "No diagnosis was recorded by the investigation."
    )

    if not supported:
        diagnosis += (
            " Approval-package assessment: no hypothesis is marked "
            "as supported. Additional evidence is required."
        )

    confidence = float(investigation.confidence or 0.0)
    confidence = max(0.0, min(1.0, confidence))

    package_id = str(uuid4())

    package_data = {
        "id": package_id,
        "incidentId": incident.id,
        "investigationId": investigation.id,
        "title": incident.title,
        "hubCode": hub_code,
        "method": investigation.method,
        "status": "pending",
        "diagnosis": diagnosis,
        "primaryHypothesis": primary_name,
        "evidenceScore": confidence,
        "evidence": evidence,
        "recommendation": recommendation,
        "risk": risk,
        "impact": impact,
        "validationPlan": [
            "Verify the relevant metric against its configured threshold.",
            "Compare observations with historical baseline evidence.",
            "Confirm the findings with an authorised operations reviewer.",
            "Record validation results before considering any operational change.",
        ],
        "rollbackPlan": [
            "No automated change or remediation is performed by this system.",
            "If a separately authorised change is made outside this system, "
            "the responsible operator must follow the organisation's "
            "approved rollback procedure.",
            "Record the outcome and update the investigation evidence.",
        ],
        "approvalHistory": [],
        "requiresHumanApproval": True,
        "executionEnabled": False,
        "assessmentNotes": {
            "evidenceScoreMeaning": (
                "Heuristic investigation score; not a calibrated probability."
            ),
            "causationConfirmed": False,
            "reviewerIdentityAuthenticated": False,
            "dataSource": "backend_investigation",
        },
    }

    package = ApprovalPackage(
        id=package_id,
        incident_id=incident.id,
        investigation_id=investigation.id,
        status="pending",
        package_data=package_data,
        requires_human_approval=True,
        execution_enabled=False,
    )

    db.add(package)
    db.commit()
    db.refresh(package)

    return package


def serialize_approval_package(
    db: Session,
    package: ApprovalPackage,
) -> dict:
    data = dict(package.package_data)

    history = (
        db.query(ApprovalDecisionRecord)
        .filter(ApprovalDecisionRecord.package_id == package.id)
        .order_by(ApprovalDecisionRecord.timestamp.asc())
        .all()
    )

    data["status"] = package.status
    data["createdAt"] = package.created_at
    data["approvalHistory"] = [
        {
            "id": item.id,
            "decision": item.decision,
            "reviewer": item.reviewer,
            "comment": item.comment,
            "timestamp": item.timestamp,
        }
        for item in history
    ]

    # These are backend safety invariants, not caller-controlled fields.
    data["requiresHumanApproval"] = True
    data["executionEnabled"] = False

    return data
