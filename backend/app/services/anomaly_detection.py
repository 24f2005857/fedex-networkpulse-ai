from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Hub,
    Incident,
    TelemetryEvent,
    AnomalyEventRecord,
)
from app.services.causal_graph import METRIC_DEFINITIONS


LEGACY_INCIDENT_KEY_PREFIX = "SCANNING_FAILURE"
INCIDENT_KEY_PREFIX = "OPERATIONAL_ANOMALY"


def get_breached_metrics(event: TelemetryEvent) -> list[str]:
    """Return every telemetry metric that breaches its configured threshold."""
    breached_metrics = []

    for metric, definition in METRIC_DEFINITIONS.items():
        value = getattr(event, metric, None)

        if value is None:
            continue

        try:
            numeric_value = float(value)
        except (TypeError, ValueError):
            continue

        threshold = float(definition["threshold"])

        if definition["direction"] == "below":
            breached = numeric_value < threshold
        elif definition["direction"] == "above":
            breached = numeric_value > threshold
        else:
            breached = False

        if breached:
            breached_metrics.append(metric)

    return breached_metrics


def detect_anomaly(event: TelemetryEvent) -> bool:
    return bool(get_breached_metrics(event))


def classify_anomaly(
    breached_metrics: list[str],
) -> tuple[str, str, str]:
    """
    Classify observed operational symptoms.

    These classifications do not establish a confirmed physical root cause.
    """
    unique_metrics = set(breached_metrics)

    if not unique_metrics:
        raise ValueError("At least one breached metric is required.")

    classifications = {
        "scan_success_rate": (
            "SCANNING_FAILURE",
            "Scanning Failure",
            "medium",
        ),
        "processing_rate": (
            "PROCESSING_CONSTRAINT",
            "Processing Constraint",
            "medium",
        ),
        "backlog": (
            "BACKLOG_CONGESTION",
            "Backlog Congestion",
            "medium",
        ),
    }

    if len(unique_metrics) == 1:
        metric = next(iter(unique_metrics))
        if metric in classifications:
            return classifications[metric]

    if len(unique_metrics) == len(METRIC_DEFINITIONS):
        return (
            "COMBINED_OPERATIONAL_FAILURE",
            "Combined Operational Failure",
            "critical",
        )

    return (
        "COMBINED_OPERATIONAL_ANOMALY",
        "Combined Operational Anomaly",
        "high",
    )


def _base_incident_key(hub: Hub) -> str:
    return f"{INCIDENT_KEY_PREFIX}:{hub.hub_code}"


def _new_incident_key(db: Session, hub: Hub) -> str:
    base_key = _base_incident_key(hub)

    existing = db.scalar(
        select(Incident.id).where(
            Incident.incident_key == base_key
        )
    )

    if existing is None:
        return base_key

    return f"{base_key}:{uuid4().hex[:12]}"


def _find_existing_incident(
    db: Session,
    hub: Hub,
) -> Incident | None:
    base_key = _base_incident_key(hub)
    legacy_key = f"{LEGACY_INCIDENT_KEY_PREFIX}:{hub.hub_code}"

    statement = (
        select(Incident)
        .where(
            Incident.hub_id == hub.id,
            Incident.status != "resolved",
            (
                (Incident.incident_key == base_key)
                | (Incident.incident_key == legacy_key)
                | Incident.incident_key.like(f"{base_key}:%")
            ),
        )
        .order_by(Incident.updated_at.desc(), Incident.id.desc())
    )

    incident = db.scalars(statement).first()

    if incident is not None and incident.incident_key == legacy_key:
        existing_base = db.scalar(
            select(Incident.id).where(
                Incident.incident_key == base_key
            )
        )

        if existing_base is None:
            incident.incident_key = base_key
        else:
            incident.incident_key = (
                f"{base_key}:{uuid4().hex[:12]}"
            )

    return incident


def _record_anomaly_event(
    db: Session,
    hub: Hub,
    event: TelemetryEvent,
    incident: Incident,
    event_type: str,
    category: str,
    category_label: str,
    severity: str,
    breached_metrics: list[str],
    summary: str,
) -> None:
    """Persist a snapshot of this anomaly and its incident lifecycle action."""

    metric_values = {
        metric: getattr(event, metric, None)
        for metric in breached_metrics
    }

    record = AnomalyEventRecord(
        hub_id=hub.id,
        telemetry_event_id=event.id,
        incident_id=incident.id,
        event_type=event_type,
        category=category,
        category_label=category_label,
        severity=severity,
        breached_metrics=list(breached_metrics),
        metric_values=metric_values,
        summary=summary,
    )

    db.add(record)


def evaluate_telemetry(
    db: Session,
    hub: Hub,
    event: TelemetryEvent,
) -> Incident | None:
    """Evaluate telemetry and create/update an incident with history."""
    breached_metrics = get_breached_metrics(event)

    if not breached_metrics:
        event.is_anomaly = False
        return None

    event.is_anomaly = True

    # Ensure the telemetry event has an ID before recording its history.
    db.flush()

    category, category_label, severity = classify_anomaly(
        breached_metrics
    )

    incident = _find_existing_incident(db, hub)

    metric_details = []

    for metric in breached_metrics:
        definition = METRIC_DEFINITIONS[metric]
        value = getattr(event, metric)

        metric_details.append(
            f"{definition['label']}: {value} {definition['unit']} "
            f"(threshold {definition['direction']} "
            f"{definition['threshold']} {definition['unit']})"
        )

    summary = (
        f"{category_label} detected at {hub.name}. "
        f"Breached indicators: {'; '.join(metric_details)}. "
        "This classification describes telemetry symptoms and "
        "does not confirm a physical root cause."
    )

    title = f"{category_label} at {hub.city}"

    if incident is None:
        incident = Incident(
            incident_key=_new_incident_key(db, hub),
            hub_id=hub.id,
            latest_event_id=event.id,
            title=title,
            summary=summary,
            severity=severity,
            status="open",
        )
        db.add(incident)
        event_type = "incident_created"

    else:
        incident.latest_event_id = event.id
        incident.title = title
        incident.summary = summary
        incident.severity = severity
        incident.updated_at = datetime.now(timezone.utc)
        event_type = "incident_updated"

    db.flush()

    _record_anomaly_event(
        db=db,
        hub=hub,
        event=event,
        incident=incident,
        event_type=event_type,
        category=category,
        category_label=category_label,
        severity=severity,
        breached_metrics=breached_metrics,
        summary=summary,
    )

    db.flush()

    return incident