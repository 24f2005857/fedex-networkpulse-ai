
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.services.llm_service import generate_diagnosis


class InvestigationState(TypedDict, total=False):
    telemetry: dict
    evidence: list[dict]
    hypotheses: list[dict]
    diagnosis: str
    confidence: float


def evidence_agent(
    state: InvestigationState,
) -> dict:
    """
    Extract structured evidence from supplied telemetry.
    """

    telemetry = state["telemetry"]

    evidence = [
        {
            "metric": "scan_success_rate",
            "value": telemetry["scan_success_rate"],
            "unit": "%",
            "threshold": 90.0,
            "status": (
                "below_threshold"
                if telemetry["scan_success_rate"] < 90.0
                else "normal"
            ),
        },
        {
            "metric": "processing_rate",
            "value": telemetry["processing_rate"],
            "unit": "parcels/hour",
            "threshold": 800.0,
            "status": (
                "below_threshold"
                if telemetry["processing_rate"] < 800.0
                else "normal"
            ),
        },
        {
            "metric": "backlog",
            "value": telemetry["backlog"],
            "unit": "parcels",
            "threshold": 300,
            "status": (
                "above_threshold"
                if telemetry["backlog"] > 300
                else "normal"
            ),
        },
    ]

    return {"evidence": evidence}


def hypothesis_agent(
    state: InvestigationState,
) -> dict:
    """
    Evaluate candidate operational hypotheses.
    """

    telemetry = state["telemetry"]

    scan_problem = telemetry["scan_success_rate"] < 90.0
    processing_problem = telemetry["processing_rate"] < 800.0
    backlog_problem = telemetry["backlog"] > 300

    hypotheses = [
        {
            "name": "Scanning system degradation",
            "supported": scan_problem,
            "confidence": (
                0.91 if scan_problem and processing_problem
                else 0.65 if scan_problem
                else 0.20
            ),
            "reason": (
                "Scanning success is below the configured threshold."
                if scan_problem
                else "Scanning success is within the configured threshold."
            ),
        },
        {
            "name": "Processing capacity constraint",
            "supported": processing_problem,
            "confidence": (
                0.88 if processing_problem and backlog_problem
                else 0.60 if processing_problem
                else 0.20
            ),
            "reason": (
                "Processing throughput is below the configured threshold."
                if processing_problem
                else "Processing throughput is within the configured threshold."
            ),
        },
        {
            "name": "Parcel backlog congestion",
            "supported": backlog_problem,
            "confidence": (
                0.86 if backlog_problem and processing_problem
                else 0.60 if backlog_problem
                else 0.20
            ),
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


def diagnosis_agent(
    state: InvestigationState,
) -> dict:
    """
    Generate an explanation using the local Qwen model.
    """

    diagnosis = generate_diagnosis(
        evidence=state["evidence"],
        hypotheses=state["hypotheses"],
    )

    supported = [
        item for item in state["hypotheses"]
        if item["supported"]
    ]

    confidence = (
        supported[0]["confidence"]
        if supported
        else 0.20
    )

    return {
        "diagnosis": diagnosis,
        "confidence": confidence,
    }


def build_investigation_graph():
    """
    Build and compile the NetworkPulse investigation workflow.
    """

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


def run_ai_investigation(
    telemetry: dict,
) -> dict:
    """
    Run the complete AI investigation workflow.
    """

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
