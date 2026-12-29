import math
from typing import Any

from app.services.causal_graph import METRIC_DEFINITIONS


# Evidence-score weights. These are engineering heuristics,
# not statistically calibrated probabilities.
PRIMARY_WEIGHT = 0.70
SUPPORTING_WEIGHT = 0.15

# Normalisation ranges used to express the severity of deviations.
SCAN_DEVIATION_RANGE = 30.0
PROCESSING_DEVIATION_RANGE = 800.0
BACKLOG_DEVIATION_RANGE = 900.0


HYPOTHESIS_DEFINITIONS = [
    {
        "name": "Scanning system degradation",
        "description": (
            "The parcel scanning process may be experiencing "
            "a hardware, software or configuration problem."
        ),
        "primary": "scan_success_rate",
        "supporting": ["processing_rate", "backlog"],
    },
    {
        "name": "Processing capacity constraint",
        "description": (
            "The hub may not be processing parcels at its "
            "expected operational throughput."
        ),
        "primary": "processing_rate",
        "supporting": ["backlog", "scan_success_rate"],
    },
    {
        "name": "Parcel backlog congestion",
        "description": (
            "Accumulating parcels may be contributing to "
            "delays in hub operations."
        ),
        "primary": "backlog",
        "supporting": ["processing_rate", "scan_success_rate"],
    },
]


DEVIATION_RANGES = {
    "scan_success_rate": SCAN_DEVIATION_RANGE,
    "processing_rate": PROCESSING_DEVIATION_RANGE,
    "backlog": BACKLOG_DEVIATION_RANGE,
}


def clamp(value: float) -> float:
    """Keep a numeric score within the range 0.0 to 1.0."""
    return max(0.0, min(1.0, value))


def indicator_severity(
    metric: str,
    value: float,
) -> float:
    """
    Calculate the normalised severity of one telemetry indicator.

    A value of 0 means no threshold breach.
    A value of 1 means the deviation has reached its
    configured normalisation range.
    """

    if metric not in METRIC_DEFINITIONS:
        raise ValueError(f"Unsupported telemetry metric: {metric}")

    definition = METRIC_DEFINITIONS[metric]
    threshold = float(definition["threshold"])
    direction = definition["direction"]

    if direction == "below":
        deviation = threshold - value
    elif direction == "above":
        deviation = value - threshold
    else:
        raise ValueError(
            f"Unsupported threshold direction for {metric}: {direction}"
        )

    return clamp(deviation / DEVIATION_RANGES[metric])


def primary_threshold_breached(
    metric: str,
    value: float,
) -> bool:
    """Determine whether the hypothesis's primary indicator is abnormal."""

    if metric not in METRIC_DEFINITIONS:
        raise ValueError(f"Unsupported telemetry metric: {metric}")

    definition = METRIC_DEFINITIONS[metric]
    threshold = float(definition["threshold"])

    if definition["direction"] == "below":
        return value < threshold

    if definition["direction"] == "above":
        return value > threshold

    raise ValueError(
        f"Unsupported threshold direction for {metric}: "
        f"{definition['direction']}"
    )


def evaluate_hypotheses(
    telemetry: dict[str, Any],
) -> list[dict[str, Any]]:
    """
    Evaluate all configured hypotheses using shared deterministic logic.

    The resulting confidence field is an evidence score in [0, 1].
    It must not be interpreted as a statistical probability.
    """

    required_fields = set(METRIC_DEFINITIONS)

    if not isinstance(telemetry, dict):
        raise ValueError("Telemetry must be a dictionary.")

    missing_fields = required_fields - telemetry.keys()

    if missing_fields:
        raise ValueError(
            "Missing telemetry fields: "
            + ", ".join(sorted(missing_fields))
        )

    try:
        values = {
            metric: float(telemetry[metric])
            for metric in required_fields
        }
    except (TypeError, ValueError) as error:
        raise ValueError("Telemetry values must be numeric.") from error

    if not all(math.isfinite(value) for value in values.values()):
        raise ValueError("Telemetry values must be finite.")

    if not 0 <= values["scan_success_rate"] <= 100:
        raise ValueError("Scan success rate must be between 0 and 100.")

    if values["processing_rate"] < 0 or values["backlog"] < 0:
        raise ValueError("Processing rate and backlog cannot be negative.")

    results = []

    for definition in HYPOTHESIS_DEFINITIONS:
        primary_metric = definition["primary"]
        primary_value = values[primary_metric]

        primary_severity = indicator_severity(
            primary_metric,
            primary_value,
        )

        supporting_scores = [
            indicator_severity(metric, values[metric])
            for metric in definition["supporting"]
        ]

        score = (
            PRIMARY_WEIGHT * primary_severity
            + SUPPORTING_WEIGHT * sum(supporting_scores)
        )

        score = round(clamp(score), 4)

        supported = primary_threshold_breached(
            primary_metric,
            primary_value,
        )

        supporting_metrics = [
            metric
            for metric in definition["supporting"]
            if indicator_severity(metric, values[metric]) > 0
        ]

        rationale = (
            f"Primary indicator {primary_metric} = {primary_value:g}. "
            f"Normalised primary severity = {primary_severity:.3f}. "
            f"Supporting abnormal indicators: "
            f"{', '.join(supporting_metrics) if supporting_metrics else 'none'}. "
            f"Evidence score = {score:.3f}. "
            f"Primary threshold breach: {'yes' if supported else 'no'}."
        )

        results.append({
            "name": definition["name"],
            "description": definition["description"],
            "confidence": score,
            "supported": supported,
            "reason": rationale,
            "rationale": rationale,
        })

    results.sort(
        key=lambda item: (
            item["supported"],
            item["confidence"],
        ),
        reverse=True,
    )

    return results