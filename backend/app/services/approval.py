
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

    match = re.search(
        r"-?\d+(?:\.\d+)?",
        str(value).replace(",", ""),
    )

    if not match:
        return None

    try:
        return float(match.group())
    except ValueError:
        return None


def _build_evidence(records: list[EvidenceRecord]) -> list[dict]:
    """Map evidence using shared metric definitions."""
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
            "metric": metric_key,
            "observedValue": record.observed_value,
            "threshold": threshold,
            "breached": breached,
            "evidenceRecordId": record.id,
        })

    return result


def _recommendation_for(
    hypothesis_name: str,
    evidence: list[dict],
) -> dict:
    """Generate advisory recommendations from the actual anomaly pattern."""
    breached = {
        item["metric"]
        for item in evidence
        if item["breached"]
    }

    scan = "scan_success_rate" in breached
    processing = "processing_rate" in breached
    backlog = "backlog" in breached

    # Multiple simultaneous operational signals.
    if scan and processing and backlog:
        return {
            "title": "Conduct a combined operational failure review",
            "description": (
                "Scanning performance, processing throughput and parcel "
                "backlog are all outside their configured thresholds. "
                "Investigate the relationships between these signals "
                "before attributing the incident to a single cause. "
                "The evidence does not confirm a physical root cause."
            ),
            "steps": [
                "Inspect scanning-system health, connectivity and error logs.",
                "Review processing throughput, equipment availability "
                "and relevant operational records.",
                "Examine parcel arrival patterns, queue ageing and "
                "downstream dispatch dependencies.",
                "Compare all three metrics against historical baselines.",
                "Have an authorised operations reviewer assess the "
                "combined findings before considering any change.",
            ],
        }

    if scan and processing:
        return {
            "title": "Review scanning and processing performance",
            "description": (
                "Scanning success and processing throughput are both "
                "below their configured thresholds. Investigate whether "
                "the signals are related without assuming that one "
                "caused the other."
            ),
            "steps": [
                "Inspect scanner health, connectivity and error records.",
                "Compare scanning performance with historical baselines.",
                "Review processing throughput and equipment availability.",
                "Check whether processing constraints coincide with "
                "the scanning degradation.",
                "Document findings for authorised human review.",
            ],
        }

    if processing and backlog:
        return {
            "title": "Review processing capacity and parcel congestion",
            "description": (
                "Processing throughput is below its configured threshold "
                "while parcel backlog is above its threshold. Investigate "
                "capacity, queue ageing and parcel-flow dependencies."
            ),
            "steps": [
                "Review processing-rate trends against historical baselines.",
                "Inspect equipment availability and processing queues.",
                "Examine parcel arrival rates and queue ageing.",
                "Review downstream sorting and dispatch dependencies.",
                "Document findings for authorised human review.",
            ],
        }

    if scan and backlog:
        return {
            "title": "Review scanning performance and parcel accumulation",
            "description": (
                "Scanning success is below its configured threshold and "
                "parcel backlog is above its threshold. Investigate "
                "scanning workflow conditions and parcel-flow records "
                "without assuming a confirmed causal relationship."
            ),
            "steps": [
                "Inspect scanner health, connectivity and error records.",
                "Review scanning performance against historical baselines.",
                "Examine parcel arrival patterns and queue ageing.",
                "Check sorting and dispatch dependencies.",
                "Document findings for authorised human review.",
            ],
        }

    if scan:
        return {
            "title": "Review scanning-system health",
            "description": (
                "Scanning success is below its configured threshold. "
                "Investigate the scanning workflow and supporting "
                "equipment. This is an evidence-based hypothesis, "
                "not a confirmed physical cause."
            ),
            "steps": [
                "Have an authorised operations engineer inspect scanner "
                "health and connectivity.",
                "Compare affected scanning stations with historical "
                "baseline observations.",
                "Review scanner error logs and recent maintenance records.",
                "Document findings for authorised human review.",
            ],
        }

    if processing:
        return {
            "title": "Review processing capacity",
            "description": (
                "Processing throughput is below its configured threshold. "
                "Assess throughput and operational capacity using "
                "available records. The evidence does not confirm "
                "a specific root cause."
            ),
            "steps": [
                "Review processing-rate trends against the hub baseline.",
                "Inspect equipment availability and processing queues.",
                "Check staffing and shift records for relevant periods.",
                "Document findings for authorised human review.",
            ],
        }

    if backlog:
        return {
            "title": "Review parcel backlog conditions",
            "description": (
                "Parcel backlog is above its configured threshold. "
                "Investigate parcel accumulation and downstream flow "
                "dependencies. This does not establish the physical "
                "cause of the backlog."
            ),
            "steps": [
                "Review backlog trends and parcel arrival patterns.",
                "Inspect queue ageing and downstream processing records.",
                "Check dependencies between sorting and dispatch.",
                "Document findings for authorised human review.",
            ],
        }

    return {
        "title": "Collect additional diagnostic evidence",
        "description": (
            f"The investigation's leading hypothesis is "
            f"'{hypothesis_name}', but no configured metric breach "
            "was identified in the selected evidence. Gather additional "
            "evidence before proposing operational changes."
        ),
        "steps": [
            "Review the investigation evidence and its timestamps.",
            "Collect relevant logs and historical baseline observations.",
            "Identify missing evidence and unresolved hypotheses.",
            "Submit an updated assessment for human review.",
        ],
    }


def _risk_for(
    severity: str,
    hypotheses: list[Hypothesis],
    evidence: list[dict],
) -> dict:
    normalized = (severity or "medium").lower()

    if normalized in {"critical", "high"}:
        level = "high"
    elif normalized == "low":
        level = "low"
    else:
        level = "medium"

    breached_metrics = [
        item["metric"]
        for item in evidence
        if item["breached"]
    ]

    factors = [
        f"Incident severity is recorded as {normalized}.",
        (
            f"{len(breached_metrics)} configured metric threshold(s) "
            "are breached in the selected investigation evidence."
        ),
        "Recommendations are advisory and have not been "
        "operationally validated.",
        "Hypothesis scores are heuristic and are not calibrated probabilities.",
    ]

    if breached_metrics:
        factors.append(
            "Breached metrics: " + ", ".join(breached_metrics) + "."
        )

    if not any(item.is_supported for item in hypotheses):
        factors.append(
            "No hypothesis is marked as supported by the investigation."
        )

    return {
        "level": level,
        "description": (
            "Risk classification is based on recorded incident severity "
            "and investigation limitations. It is not a validated "
            "operational risk prediction."
        ),
        "factors": factors,
    }


def _impact_for(hub_code: str, evidence: list[dict]) -> dict:
    affected = [f"Hub {hub_code}"]

    for item in evidence:
        if item["breached"]:
            definition = METRIC_DEFINITIONS.get(item["metric"])
            label = (
                definition["label"]
                if definition
                else item["metric"]
            )
            affected.append(label)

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


def _validation_plan(evidence: list[dict]) -> list[str]:
    """Build validation steps for the metrics actually under investigation."""
    plan = []

    for item in evidence:
        if not item["breached"]:
            continue

        definition = METRIC_DEFINITIONS.get(item["metric"])

        if definition is None:
            continue

        label = definition["label"]
        threshold = item["threshold"]

        plan.append(
            f"Verify {label} against its configured threshold "
            f"of {threshold}."
        )

    plan.extend([
        "Compare new observations with historical baseline evidence.",
        "Confirm the findings with an authorised operations reviewer.",
        "Record validation results before considering any operational change.",
    ])

    if not any(item["breached"] for item in evidence):
        plan.insert(
            0,
            "Collect fresh telemetry and verify whether any configured "
            "metric threshold is breached.",
        )

    return plan


def _rollback_plan() -> list[str]:
    return [
        "No automated change or remediation is performed by this system.",
        (
            "If a separately authorised change is made outside this system, "
            "the responsible operator must follow the organisation's "
            "approved rollback procedure."
        ),
        "Record the outcome and update the investigation evidence.",
    ]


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

    supported = [
        item for item in hypotheses
        if item.is_supported
    ]

    primary = supported[0] if supported else (
        hypotheses[0] if hypotheses else None
    )

    primary_name = (
        primary.name if primary else "Insufficient evidence"
    )

    evidence = _build_evidence(evidence_records)

    recommendation = _recommendation_for(
        primary_name,
        evidence,
    )

    risk = _risk_for(
        incident.severity,
        hypotheses,
        evidence,
    )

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
        "validationPlan": _validation_plan(evidence),
        "rollbackPlan": _rollback_plan(),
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
