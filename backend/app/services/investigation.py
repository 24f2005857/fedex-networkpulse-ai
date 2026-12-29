from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    EvidenceRecord,
    Hypothesis,
    Incident,
    Investigation,
    InvestigationAuditRecord,
    TelemetryEvent,
)
from app.services.hypothesis_scoring import evaluate_hypotheses


def record_investigation_audit(
    db: Session,
    investigation_id: int,
    event_type: str,
    details: dict,
) -> InvestigationAuditRecord:
    """Append a structured audit event to an investigation."""

    record = InvestigationAuditRecord(
        investigation_id=investigation_id,
        event_type=event_type,
        details=details,
    )

    db.add(record)
    return record


def run_investigation(
    db: Session,
    incident: Incident,
    method: str = "standard",
    commit: bool = True,
) -> Investigation:
    if method not in {"standard", "ai"}:
        raise ValueError("Investigation method must be standard or ai.")

    latest_event = None

    if incident.latest_event_id is not None:
        candidate = db.get(
            TelemetryEvent,
            incident.latest_event_id,
        )

        if (
            candidate is not None
            and candidate.hub_id == incident.hub_id
            and candidate.is_anomaly
        ):
            latest_event = candidate

    if latest_event is None:
        latest_event = db.scalar(
            select(TelemetryEvent)
            .where(
                TelemetryEvent.hub_id == incident.hub_id,
                TelemetryEvent.is_anomaly.is_(True),
            )
            .order_by(
                TelemetryEvent.timestamp.desc(),
                TelemetryEvent.id.desc(),
            )
            .limit(1)
        )

    if latest_event is None:
        raise ValueError(
            "No anomalous telemetry events are available for this incident."
        )

    historical_events = db.scalars(
        select(TelemetryEvent)
        .where(
            TelemetryEvent.hub_id == incident.hub_id,
            TelemetryEvent.id != latest_event.id,
            TelemetryEvent.is_anomaly.is_(False),
            TelemetryEvent.timestamp <= latest_event.timestamp,
        )
        .order_by(
            TelemetryEvent.timestamp.desc(),
            TelemetryEvent.id.desc(),
        )
        .limit(20)
    ).all()

    baseline_scan = (
        sum(event.scan_success_rate for event in historical_events)
        / len(historical_events)
        if historical_events else None
    )

    baseline_processing = (
        sum(event.processing_rate for event in historical_events)
        / len(historical_events)
        if historical_events else None
    )

    baseline_backlog = (
        sum(event.backlog for event in historical_events)
        / len(historical_events)
        if historical_events else None
    )

    investigation = Investigation(
        incident_id=incident.id,
        telemetry_event_id=latest_event.id,
        method=method,
        status="running",
        diagnosis="Investigation in progress.",
        confidence=0.0,
    )

    db.add(investigation)
    db.flush()

    record_investigation_audit(
        db,
        investigation.id,
        "investigation_started",
        {
            "incident_id": incident.id,
            "method": method,
        },
    )

    record_investigation_audit(
        db,
        investigation.id,
        "telemetry_selected",
        {
            "telemetry_event_id": latest_event.id,
            "hub_id": incident.hub_id,
            "is_anomaly": latest_event.is_anomaly,
            "historical_baseline_events_used": len(historical_events),
        },
    )

    evidence_items = [
        EvidenceRecord(
            investigation_id=investigation.id,
            event_id=latest_event.id,
            evidence_type="scan_success_rate",
            description="Latest parcel scanning success rate.",
            observed_value=f"{latest_event.scan_success_rate:.2f}%",
        ),
        EvidenceRecord(
            investigation_id=investigation.id,
            event_id=latest_event.id,
            evidence_type="processing_rate",
            description="Latest parcel processing throughput.",
            observed_value=(
                f"{latest_event.processing_rate:.2f} parcels/hour"
            ),
        ),
        EvidenceRecord(
            investigation_id=investigation.id,
            event_id=latest_event.id,
            evidence_type="backlog",
            description="Current parcel backlog at the affected hub.",
            observed_value=f"{latest_event.backlog} parcels",
        ),
    ]

    if baseline_scan is not None:
        evidence_items.extend([
            EvidenceRecord(
                investigation_id=investigation.id,
                event_id=None,
                evidence_type="historical_scan_baseline",
                description=(
                    "Average scan success rate across available "
                    "previous normal telemetry events."
                ),
                observed_value=f"{baseline_scan:.2f}%",
            ),
            EvidenceRecord(
                investigation_id=investigation.id,
                event_id=None,
                evidence_type="historical_processing_baseline",
                description=(
                    "Average processing rate across previous "
                    "normal telemetry events."
                ),
                observed_value=(
                    f"{baseline_processing:.2f} parcels/hour"
                ),
            ),
            EvidenceRecord(
                investigation_id=investigation.id,
                event_id=None,
                evidence_type="historical_backlog_baseline",
                description=(
                    "Average backlog across previous normal telemetry events."
                ),
                observed_value=f"{baseline_backlog:.2f} parcels",
            ),
        ])

    db.add_all(evidence_items)
    db.flush()

    record_investigation_audit(
        db,
        investigation.id,
        "evidence_collected",
        {
            "evidence_record_ids": [
                item.id for item in evidence_items
            ],
            "evidence_types": [
                item.evidence_type for item in evidence_items
            ],
            "source_telemetry_event_id": latest_event.id,
            "historical_baseline_events_used": len(historical_events),
        },
    )

    telemetry = {
        "scan_success_rate": latest_event.scan_success_rate,
        "processing_rate": latest_event.processing_rate,
        "backlog": latest_event.backlog,
    }

    hypotheses = evaluate_hypotheses(telemetry)

    hypothesis_records = [
        Hypothesis(
            investigation_id=investigation.id,
            name=item["name"],
            description=item["description"],
            confidence=item["confidence"],
            is_supported=item["supported"],
            rationale=item["rationale"],
        )
        for item in hypotheses
    ]

    db.add_all(hypothesis_records)
    db.flush()

    record_investigation_audit(
        db,
        investigation.id,
        "hypotheses_scored",
        {
            "hypotheses": [
                {
                    "name": item["name"],
                    "confidence": item["confidence"],
                    "supported": item["supported"],
                }
                for item in hypotheses
            ],
            "scoring_method": "deterministic_heuristic",
        },
    )

    supported = [
        item for item in hypotheses
        if item["supported"]
    ]

    if supported:
        primary = supported[0]

        investigation.diagnosis = (
            f"Primary supported hypothesis: {primary['name']}. "
            f"{primary['rationale']} "
            "The score represents an evidence score, not a calibrated "
            "probability. This is a telemetry-based hypothesis, not a "
            "confirmed physical root cause."
        )

        investigation.confidence = primary["confidence"]
        primary_hypothesis = primary["name"]

    else:
        investigation.diagnosis = (
            "INCONCLUSIVE: The available telemetry does not support "
            "any configured root-cause hypothesis. Further evidence "
            "is required."
        )

        investigation.confidence = 0.0
        primary_hypothesis = None

    investigation.status = "completed"

    record_investigation_audit(
        db,
        investigation.id,
        "diagnosis_established",
        {
            "diagnosis_source": "deterministic",
            "primary_hypothesis": primary_hypothesis,
            "confidence_score": investigation.confidence,
            "confidence_interpretation": (
                "heuristic_score_not_calibrated_probability"
            ),
            "physical_root_cause_confirmed": False,
        },
    )

    record_investigation_audit(
        db,
        investigation.id,
        "investigation_completed",
        {
            "status": investigation.status,
            "method": method,
        },
    )

    if commit:
        db.commit()
        db.refresh(investigation)
    else:
        db.flush()

    return investigation