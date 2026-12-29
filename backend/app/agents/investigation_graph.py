import logging
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.services.causal_graph import METRIC_DEFINITIONS
from app.services.hypothesis_scoring import evaluate_hypotheses
from app.services.llm_service import generate_diagnosis, MODEL_NAME


logger = logging.getLogger(__name__)


class InvestigationState(TypedDict, total=False):
    telemetry: dict
    evidence: list[dict]
    hypotheses: list[dict]
    diagnosis: str
    llm_explanation: str | None
    confidence: float
    diagnosis_source: str
    llm_status: str
    llm_model: str


def evidence_agent(state: InvestigationState) -> dict:
    """Extract structured evidence using shared metric definitions."""

    telemetry = state["telemetry"]

    metric_descriptions = {
        "scan_success_rate": "Observed parcel scanning success rate.",
        "processing_rate": "Observed parcel processing throughput.",
        "backlog": "Observed parcel backlog at the affected hub.",
    }

    evidence = []

    for metric, definition in METRIC_DEFINITIONS.items():
        value = float(telemetry[metric])

        if metric == "scan_success_rate":
            observed_value = f"{value:.2f}%"
        elif metric == "processing_rate":
            observed_value = f"{value:.2f} parcels/hour"
        else:
            observed_value = f"{value:g} parcels"

        evidence.append({
            "name": definition["label"],
            "metric": metric,
            "observed_value": observed_value,
            "threshold": definition["threshold"],
            "threshold_direction": definition["direction"],
            "description": (
                f"{metric_descriptions[metric]} "
                f"Configured threshold: "
                f"{definition['direction']} "
                f"{definition['threshold']} "
                f"{definition['unit']}."
            ),
        })

    return {"evidence": evidence}


def hypothesis_agent(state: InvestigationState) -> dict:
    """Evaluate hypotheses using deterministic scoring."""

    hypotheses = evaluate_hypotheses(state["telemetry"])

    return {"hypotheses": hypotheses}


def diagnosis_agent(state: InvestigationState) -> dict:
    """
    Establish the authoritative diagnosis deterministically.

    Ollama generates a separate supplementary explanation.
    Its output never modifies the diagnosis or confidence.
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

    primary = supported[0] if supported else None

    confidence = (
        float(primary["confidence"])
        if primary is not None
        else 0.0
    )

    if primary is None:
        deterministic_diagnosis = (
            "INCONCLUSIVE: The available telemetry does not support "
            "any configured operational hypothesis. Further evidence "
            "is required before identifying a likely operational issue."
        )
    else:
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

        deterministic_diagnosis = " ".join(diagnosis_parts)

    # Prepare the deterministic primary hypothesis for Ollama.
    primary_for_llm = None

    if primary is not None:
        primary_for_llm = {
            "name": primary["name"],
            "confidence": confidence,
            "supported": True,
            "reason": (
                primary.get("rationale")
                or primary.get("reason")
                or ""
            ),
        }

    hypothesis_data = [
        {
            "name": item.get("name"),
            "confidence": item.get("confidence"),
            "supported": item.get("supported"),
            "reason": (
                item.get("rationale")
                or item.get("reason")
                or ""
            ),
        }
        for item in hypotheses
    ]

    # Ollama output is supplementary and stored separately.
    llm_explanation = generate_diagnosis(
        evidence=state["evidence"],
        hypotheses=hypothesis_data,
        primary_hypothesis=primary_for_llm,
    )

    if llm_explanation:
        llm_status = "success"
    else:
        llm_status = "unavailable_or_invalid"

    return {
        # These remain deterministic regardless of LLM output.
        "diagnosis": deterministic_diagnosis,
        "confidence": confidence,
        "diagnosis_source": "deterministic",
        # Supplementary LLM information is a separate field.
        "llm_explanation": llm_explanation,
        "llm_status": llm_status,
        "llm_model": MODEL_NAME,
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
    """Validate telemetry and run the investigation workflow."""

    required_fields = set(METRIC_DEFINITIONS)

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

    # Record execution metadata without logging telemetry or diagnosis text.
    logger.info(
        "Investigation completed: source=%s, llm_status=%s, model=%s",
        result.get("diagnosis_source", "unknown"),
        result.get("llm_status", "unknown"),
        result.get("llm_model", MODEL_NAME),
    )

    return {
        "evidence": result["evidence"],
        "hypotheses": result["hypotheses"],
        "diagnosis": result["diagnosis"],
        "confidence": result["confidence"],
        "diagnosis_source": result.get("diagnosis_source"),
        "llm_explanation": result.get("llm_explanation"),
        "llm_status": result.get("llm_status"),
        "llm_model": result.get("llm_model"),
    }