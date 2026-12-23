
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    EvidenceRecord,
    Hypothesis,
    Incident,
    Investigation,
    TelemetryEvent,
)
from app.services.hypothesis_scoring import evaluate_hypotheses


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
        latest_event = db.get(
            TelemetryEvent,
            incident.latest_event_id,
        )

    if latest_event is None:
        latest_event = db.scalar(
            select(TelemetryEvent)
            .where(TelemetryEvent.hub_id == incident.hub_id)
            .order_by(TelemetryEvent.timestamp.desc())
            .limit(1)
        )

    if latest_event is None:
        raise ValueError(
            "No telemetry events are available for this incident."
        )

    historical_events = db.scalars(
        select(TelemetryEvent)
        .where(
            TelemetryEvent.hub_id == incident.hub_id,
            TelemetryEvent.id != latest_event.id,
            TelemetryEvent.is_anomaly.is_(False),
        )
        .order_by(TelemetryEvent.timestamp.desc())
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

    supported = [
        item for item in hypotheses if item["supported"]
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
    else:
        investigation.diagnosis = (
            "INCONCLUSIVE: The available telemetry does not support "
            "any configured root-cause hypothesis. Further evidence "
            "is required."
        )
        investigation.confidence = 0.0

    investigation.status = "completed"

    if commit:
        db.commit()
        db.refresh(investigation)
    else:
        # Keep all changes inside the caller's transaction.
        db.flush()

    return investigation
