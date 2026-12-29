
import pytest

from app.services.hypothesis_scoring import evaluate_hypotheses


def test_normal_telemetry_supports_no_hypotheses():
    telemetry = {
        "scan_success_rate": 98.6,
        "processing_rate": 1250.0,
        "backlog": 120,
    }

    results = evaluate_hypotheses(telemetry)

    assert len(results) == 3
    assert all(not item["supported"] for item in results)
    assert all(item["confidence"] == 0.0 for item in results)


def test_isolated_scanning_failure():
    telemetry = {
        "scan_success_rate": 72.0,
        "processing_rate": 1250.0,
        "backlog": 120,
    }

    results = evaluate_hypotheses(telemetry)

    supported = [
        item["name"]
        for item in results
        if item["supported"]
    ]

    assert supported == ["Scanning system degradation"]

    scanning = results[0]

    assert scanning["confidence"] > 0
    assert scanning["confidence"] <= 1
    assert "Primary threshold breach: yes" in scanning["reason"]


def test_isolated_processing_failure():
    telemetry = {
        "scan_success_rate": 98.6,
        "processing_rate": 600.0,
        "backlog": 120,
    }

    results = evaluate_hypotheses(telemetry)

    supported = [
        item["name"]
        for item in results
        if item["supported"]
    ]

    assert supported == ["Processing capacity constraint"]


def test_combined_scanning_failure_ranks_hypotheses():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    results = evaluate_hypotheses(telemetry)

    assert len(results) == 3
    assert all(item["supported"] for item in results)

    assert results[0]["name"] == "Scanning system degradation"

    scores = [
        item["confidence"]
        for item in results
    ]

    assert scores == sorted(scores, reverse=True)
    assert all(0 <= score <= 1 for score in scores)


def test_missing_telemetry_field_is_rejected():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
    }

    with pytest.raises(ValueError, match="Missing telemetry fields"):
        evaluate_hypotheses(telemetry)


def test_non_numeric_telemetry_is_rejected():
    telemetry = {
        "scan_success_rate": "invalid",
        "processing_rate": 640.0,
        "backlog": 420,
    }

    with pytest.raises(ValueError, match="numeric"):
        evaluate_hypotheses(telemetry)


def test_out_of_range_scan_rate_is_rejected():
    telemetry = {
        "scan_success_rate": 120.0,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    with pytest.raises(ValueError, match="between 0 and 100"):
        evaluate_hypotheses(telemetry)


def test_negative_processing_rate_is_rejected():
    telemetry = {
        "scan_success_rate": 98.6,
        "processing_rate": -100.0,
        "backlog": 120,
    }

    with pytest.raises(ValueError, match="cannot be negative"):
        evaluate_hypotheses(telemetry)

def test_isolated_backlog_congestion():
    telemetry = {
        "scan_success_rate": 98.6,
        "processing_rate": 1250.0,
        "backlog": 450,
    }

    results = evaluate_hypotheses(telemetry)

    supported = [
        item["name"]
        for item in results
        if item["supported"]
    ]

    assert supported == ["Parcel backlog congestion"]