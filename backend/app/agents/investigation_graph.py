
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.services.llm_service import generate_diagnosis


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
    """Evaluate candidate operational hypotheses deterministically."""

    telemetry = state["telemetry"]

    scan_problem = telemetry["scan_success_rate"] < 90.0
    processing_problem = telemetry["processing_rate"] < 800.0
    backlog_problem = telemetry["backlog"] > 300

    hypotheses = [
        {
            "name": "Scanning system degradation",
            "description": (
                "The parcel scanning process may be experiencing "
                "a hardware, software or configuration problem."
            ),
            "confidence": 0.91 if scan_problem else 0.20,
            "supported": scan_problem,
            "reason": (
                "Scanning success is below the configured threshold."
                if scan_problem
                else "Scanning success is within the configured threshold."
            ),
        },
        {
            "name": "Processing capacity constraint",
            "description": (
                "The hub may not be processing parcels "
                "at its expected operational throughput."
            ),
            "confidence": 0.88 if processing_problem else 0.20,
            "supported": processing_problem,
            "reason": (
                "Processing throughput is below the configured threshold."
                if processing_problem
                else "Processing throughput is within the configured threshold."
            ),
        },
        {
            "name": "Parcel backlog congestion",
            "description": (
                "Accumulating parcels may be contributing "
                "to delays in hub operations."
            ),
            "confidence": 0.86 if backlog_problem else 0.20,
            "supported": backlog_problem,
            "reason": (
                "Parcel backlog exceeds the configured threshold."
                if backlog_problem
                else "Parcel backlog is within the configured threshold."
            ),
        },
    ]

    hypotheses.sort(
        key=lambda item: item["confidence"],
        reverse=True,
    )

    return {"hypotheses": hypotheses}


def diagnosis_agent(state: InvestigationState) -> dict:
    """Generate an evidence-grounded explanation using Ollama."""

    hypotheses = state["hypotheses"]

    supported = [
        item
        for item in hypotheses
        if item["supported"]
    ]

    primary = supported[0] if supported else None

    confidence = (
        primary["confidence"]
        if primary is not None
        else 0.20
    )

    diagnosis = generate_diagnosis(
        evidence=state["evidence"],
        hypotheses=hypotheses,
        primary_hypothesis=primary,
    )

    return {
        "diagnosis": diagnosis,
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
    """Run the complete AI investigation workflow."""

    required_fields = {
        "scan_success_rate",
        "processing_rate",
        "backlog",
    }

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
