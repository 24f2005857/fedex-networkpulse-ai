
from typing import Any


METRIC_DEFINITIONS = {
    "scan_success_rate": {
        "label": "Scan Success Rate",
        "unit": "%",
        "threshold": 90.0,
        "direction": "below",
    },
    "processing_rate": {
        "label": "Processing Rate",
        "unit": "parcels/hour",
        "threshold": 800.0,
        "direction": "below",
    },
    "backlog": {
        "label": "Parcel Backlog",
        "unit": "parcels",
        "threshold": 300.0,
        "direction": "above",
    },
}


HYPOTHESIS_METRICS = {
    "Scanning system degradation": {
        "primary": "scan_success_rate",
        "supporting": ["processing_rate", "backlog"],
    },
    "Processing capacity constraint": {
        "primary": "processing_rate",
        "supporting": ["backlog", "scan_success_rate"],
    },
    "Parcel backlog congestion": {
        "primary": "backlog",
        "supporting": ["processing_rate", "scan_success_rate"],
    },
}


def build_causal_graph(
    telemetry: dict[str, Any],
    hypotheses: list[dict[str, Any]],
    event_id: int | None = None,
    incident_id: int | None = None,
) -> dict[str, Any]:
    """
    Build an evidence relationship graph from telemetry
    and evaluated hypotheses.

    Relationships describe evidence support, not confirmed
    physical causation.
    """

    required_fields = set(METRIC_DEFINITIONS)

    if not isinstance(telemetry, dict):
        raise ValueError("Telemetry must be a dictionary.")

    if not required_fields.issubset(telemetry):
        raise ValueError("Required telemetry measurements are missing.")

    if not isinstance(hypotheses, list):
        raise ValueError("Hypotheses must be a list.")

    nodes = []
    edges = []

    event_node_id = (
        f"event-{event_id}"
        if event_id is not None
        else "source-event"
    )

    nodes.append({
        "id": event_node_id,
        "type": "telemetry_event",
        "label": f"Telemetry Event {event_id}" if event_id is not None else "Source Telemetry",
        "details": "Observed operational telemetry snapshot.",
    })

    if incident_id is not None:
        incident_node_id = f"incident-{incident_id}"

        nodes.append({
            "id": incident_node_id,
            "type": "incident",
            "label": f"Incident {incident_id}",
            "details": "Incident associated with this investigation.",
        })

        edges.append({
            "source": event_node_id,
            "target": incident_node_id,
            "relationship": "associated_with",
            "confirmed": True,
        })

    metric_node_ids = {}

    for metric, definition in METRIC_DEFINITIONS.items():
        value = float(telemetry[metric])

        if definition["direction"] == "below":
            breached = value < definition["threshold"]
        else:
            breached = value > definition["threshold"]

        metric_node_id = f"metric-{metric}"
        metric_node_ids[metric] = metric_node_id

        nodes.append({
            "id": metric_node_id,
            "type": "telemetry_metric",
            "label": definition["label"],
            "value": value,
            "unit": definition["unit"],
            "threshold": definition["threshold"],
            "breached": breached,
        })

        edges.append({
            "source": event_node_id,
            "target": metric_node_id,
            "relationship": "contains_measurement",
            "confirmed": True,
        })

    for hypothesis in hypotheses:
        name = hypothesis["name"]

        if name not in HYPOTHESIS_METRICS:
            continue

        hypothesis_node_id = (
            "hypothesis-"
            + name.lower().replace(" ", "-")
        )

        supported = bool(hypothesis["supported"])

        nodes.append({
            "id": hypothesis_node_id,
            "type": "hypothesis",
            "label": name,
            "supported": supported,
            "evidence_score": float(hypothesis["confidence"]),
            "status": "supported" if supported else "not_supported",
            "details": hypothesis.get(
                "reason",
                hypothesis.get("rationale", ""),
            ),
        })

        definition = HYPOTHESIS_METRICS[name]

        for metric in [
            definition["primary"],
            *definition["supporting"],
        ]:
            edges.append({
                "source": metric_node_ids[metric],
                "target": hypothesis_node_id,
                "relationship": (
                    "primary_indicator"
                    if metric == definition["primary"]
                    else "supporting_indicator"
                ),
                "confirmed": False,
                "evidence_status": (
                    "abnormal"
                    if (
                        (
                            metric == "scan_success_rate"
                            and float(telemetry[metric]) < 90.0
                        )
                        or (
                            metric == "processing_rate"
                            and float(telemetry[metric]) < 800.0
                        )
                        or (
                            metric == "backlog"
                            and float(telemetry[metric]) > 300.0
                        )
                    )
                    else "within_threshold"
                ),
            })

    return {
        "graph_type": "telemetry_evidence_relationship_graph",
        "causation_confirmed": False,
        "nodes": nodes,
        "edges": edges,
        "summary": {
            "node_count": len(nodes),
            "edge_count": len(edges),
            "hypothesis_count": len(hypotheses),
            "supported_hypotheses": sum(
                1 for item in hypotheses if item["supported"]
            ),
        },
    }
