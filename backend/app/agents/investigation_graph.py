
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.services.hypothesis_scoring import evaluate_hypotheses


class InvestigationState(TypedDict, total=False):
    telemetry: dict
    evidence: list[dict]
    hypotheses: list[dict]
    diagnosis: str
    confidence: float


def evidence_agent(state: InvestigationState) -> dict:
    """Extract structured evidence from supplied telemetry."""

    telemetry = state["telemetry"]

    evidence = [
        {
            "name": "Scan Success Rate",
            "observed_value": f"{telemetry['scan_success_rate']:.2f}%",
            "description": (
                "Observed parcel scanning success rate. "
                "Warning threshold: 90%."
            ),
        },
        {
            "name": "Processing Rate",
            "observed_value": (
                f"{telemetry['processing_rate']:.2f} parcels/hour"
            ),
            "description": (
                "Observed parcel processing throughput. "
                "Warning threshold: 800 parcels/hour."
            ),
        },
        {
            "name": "Parcel Backlog",
            "observed_value": f"{telemetry['backlog']} parcels",
            "description": (
                "Observed parcel backlog. "
                "Warning threshold: 300 parcels."
            ),
        },
    ]

    return {"evidence": evidence}


def hypothesis_agent(state: InvestigationState) -> dict:
    """Evaluate hypotheses using the shared deterministic scoring engine."""

    hypotheses = evaluate_hypotheses(state["telemetry"])

    return {"hypotheses": hypotheses}


def diagnosis_agent(state: InvestigationState) -> dict:
    """
    Build the authoritative diagnosis from deterministic evidence.

    The scoring engine selects the primary hypothesis. An LLM must
    not override the selected hypothesis or its confidence.
    """

    hypotheses = state["hypotheses"]

    supported = sorted(
        [
            item
            for item in hypotheses
            if item.get("supported") is True
        ],
        key=lambda item: item.get("confidence", 0.0),
        reverse=True,
    )

    if not supported:
        return {
            "diagnosis": (
                "INCONCLUSIVE: The available telemetry does not support "
                "any configured root-cause hypothesis. Further evidence "
                "is required before identifying a likely operational issue."
            ),
            "confidence": 0.0,
        }

    primary = supported[0]
    confidence = float(primary["confidence"])

    rationale = (
        primary.get("rationale")
        or primary.get("reason")
        or "The available telemetry supports this hypothesis."
    )

    evidence_summary = "; ".join(
        f"{item['name']}: {item['observed_value']}"
        for item in state["evidence"]
    )

    diagnosis_parts = [
        f"Primary supported hypothesis: {primary['name']}.",
        f"Evidence-based rationale: {rationale}",
        f"Observed telemetry: {evidence_summary}.",
        (
            f"Evidence score: {confidence:.2f}. "
            "This is a heuristic score, not a calibrated probability."
        ),
    ]

    other_supported = supported[1:]

    if other_supported:
        contributing = ", ".join(
            item["name"] for item in other_supported
        )
        diagnosis_parts.append(
            f"Other supported operational concerns: {contributing}."
        )

    diagnosis_parts.append(
        "This is a telemetry-based hypothesis, not a confirmed "
        "physical root cause. Additional operational evidence is "
        "required for confirmation."
    )

    return {
        "diagnosis": " ".join(diagnosis_parts),
        "confidence": confidence,
    }


def build_investigation_graph():
    """Build and compile the NetworkPulse investigation workflow."""

    workflow = StateGraph(InvestigationState)

    workflow.add_node("evidence_agent", evidence_agent)
    workflow.add_node("hypothesis_agent", hypothesis_agent)
    workflow.add_node("diagnosis_agent", diagnosis_agent)

    workflow.add_edge(START, "evidence_agent")
    workflow.add_edge("evidence_agent", "hypothesis_agent")
    workflow.add_edge("hypothesis_agent", "diagnosis_agent")
    workflow.add_edge("diagnosis_agent", END)

    return workflow.compile()


investigation_graph = build_investigation_graph()


def run_ai_investigation(telemetry: dict) -> dict:
    """Run the complete investigation workflow."""

    required_fields = {
        "scan_success_rate",
        "processing_rate",
        "backlog",
    }

    if not isinstance(telemetry, dict):
        raise ValueError("Telemetry must be a dictionary.")

    if not required_fields.issubset(telemetry):
        raise ValueError(
            "Telemetry must include scan_success_rate, "
            "processing_rate and backlog."
        )

    result = investigation_graph.invoke(
        {"telemetry": telemetry}
    )

    return {
        "evidence": result["evidence"],
        "hypotheses": result["hypotheses"],
        "diagnosis": result["diagnosis"],
        "confidence": result["confidence"],
    }
