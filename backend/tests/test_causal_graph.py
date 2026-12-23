
from app.services.causal_graph import build_causal_graph
from app.services.hypothesis_scoring import evaluate_hypotheses


def test_graph_contains_event_metrics_and_hypotheses():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    hypotheses = evaluate_hypotheses(telemetry)

    graph = build_causal_graph(
        telemetry=telemetry,
        hypotheses=hypotheses,
        event_id=26,
        incident_id=1,
    )

    assert graph["causation_confirmed"] is False
    assert graph["graph_type"] == (
        "telemetry_evidence_relationship_graph"
    )

    assert graph["summary"]["node_count"] == 8
    assert graph["summary"]["hypothesis_count"] == 3
    assert graph["summary"]["supported_hypotheses"] == 3

    node_ids = {
        node["id"] for node in graph["nodes"]
    }

    assert "event-26" in node_ids
    assert "incident-1" in node_ids
    assert "metric-scan_success_rate" in node_ids
    assert "metric-processing_rate" in node_ids
    assert "metric-backlog" in node_ids


def test_graph_marks_primary_and_supporting_relationships():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    hypotheses = evaluate_hypotheses(telemetry)
    graph = build_causal_graph(telemetry, hypotheses)

    relationships = {
        edge["relationship"]
        for edge in graph["edges"]
    }

    assert "primary_indicator" in relationships
    assert "supporting_indicator" in relationships


def test_graph_marks_threshold_breaches():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    hypotheses = evaluate_hypotheses(telemetry)
    graph = build_causal_graph(telemetry, hypotheses)

    metric_nodes = {
        node["id"]: node
        for node in graph["nodes"]
        if node["type"] == "telemetry_metric"
    }

    assert metric_nodes["metric-scan_success_rate"]["breached"]
    assert metric_nodes["metric-processing_rate"]["breached"]
    assert metric_nodes["metric-backlog"]["breached"]


def test_normal_telemetry_produces_inconclusive_hypotheses():
    telemetry = {
        "scan_success_rate": 98.6,
        "processing_rate": 1250.0,
        "backlog": 120,
    }

    hypotheses = evaluate_hypotheses(telemetry)
    graph = build_causal_graph(telemetry, hypotheses)

    assert graph["summary"]["supported_hypotheses"] == 0

    hypothesis_nodes = [
        node for node in graph["nodes"]
        if node["type"] == "hypothesis"
    ]

    assert len(hypothesis_nodes) == 3
    assert all(
        node["status"] == "not_supported"
        for node in hypothesis_nodes
    )


def test_graph_does_not_claim_confirmed_causation():
    telemetry = {
        "scan_success_rate": 72.4,
        "processing_rate": 640.0,
        "backlog": 420,
    }

    hypotheses = evaluate_hypotheses(telemetry)
    graph = build_causal_graph(telemetry, hypotheses)

    assert graph["causation_confirmed"] is False

    hypothesis_edges = [
        edge for edge in graph["edges"]
        if edge["relationship"] in {
            "primary_indicator",
            "supporting_indicator",
        }
    ]

    assert hypothesis_edges
    assert all(
        edge["confirmed"] is False
        for edge in hypothesis_edges
    )


def test_graph_rejects_missing_telemetry():
    try:
        build_causal_graph(
            telemetry={"scan_success_rate": 72.4},
            hypotheses=[],
        )
        assert False, "Expected ValueError"
    except ValueError:
        pass
