
from app.agents.investigation_graph import diagnosis_agent


def test_primary_diagnosis_matches_highest_supported_hypothesis():
    hypotheses = [
        {
            "name": "Parcel backlog congestion",
            "confidence": 0.86,
            "supported": True,
            "rationale": "Parcel backlog exceeds the configured threshold.",
        },
        {
            "name": "Scanning system degradation",
            "confidence": 0.91,
            "supported": True,
            "rationale": "Scanning success is below the configured threshold.",
        },
        {
            "name": "Processing capacity constraint",
            "confidence": 0.88,
            "supported": True,
            "rationale": "Processing throughput is below the configured threshold.",
        },
    ]

    result = diagnosis_agent({
        "hypotheses": hypotheses,
        "evidence": [
            {
                "name": "Scan Success Rate",
                "observed_value": "72.40%",
            },
            {
                "name": "Processing Rate",
                "observed_value": "640.00 parcels/hour",
            },
            {
                "name": "Parcel Backlog",
                "observed_value": "420 parcels",
            },
        ],
    })

    assert result["confidence"] == 0.91
    assert "Primary supported hypothesis: Scanning system degradation." in (
        result["diagnosis"]
    )
    assert "Evidence score: 0.91" in result["diagnosis"]
    assert "not a confirmed physical root cause" in result["diagnosis"]


def test_diagnosis_is_inconclusive_without_supported_hypotheses():
    result = diagnosis_agent({
        "hypotheses": [
            {
                "name": "Scanning system degradation",
                "confidence": 0.20,
                "supported": False,
                "rationale": "Scanning success is within the threshold.",
            },
        ],
        "evidence": [],
    })

    assert result["confidence"] == 0.0
    assert result["diagnosis"].startswith("INCONCLUSIVE:")
