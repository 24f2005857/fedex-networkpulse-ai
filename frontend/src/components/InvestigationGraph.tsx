
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  GitBranch,
  RefreshCw,
} from "lucide-react";

import {
  getInvestigationGraph,
  type InvestigationGraphNode,
  type InvestigationGraphResponse,
} from "../services/api";

interface InvestigationGraphProps {
  investigationId: number;
}

interface GraphPosition {
  x: number;
  y: number;
}

const NODE_WIDTH = 230;
const NODE_HEIGHT = 112;
const SVG_WIDTH = 1120;

function getNodePosition(
  node: InvestigationGraphNode,
  index: number,
  nodes: InvestigationGraphNode[]
): GraphPosition {
  const metrics = nodes.filter(
    (item) => item.type === "telemetry_metric"
  );

  const hypotheses = nodes.filter(
    (item) => item.type === "hypothesis"
  );

  switch (node.type) {
    case "telemetry_event":
      return { x: 40, y: 210 };

    case "incident":
      return { x: 40, y: 390 };

    case "telemetry_metric": {
      const metricIndex = metrics.findIndex(
        (item) => item.id === node.id
      );

      return {
        x: 410,
        y: 75 + metricIndex * 175,
      };
    }

    case "hypothesis": {
      const hypothesisIndex = hypotheses.findIndex(
        (item) => item.id === node.id
      );

      return {
        x: 820,
        y: 75 + hypothesisIndex * 175,
      };
    }

    default:
      return {
        x: 40 + (index % 3) * 370,
        y: 75 + Math.floor(index / 3) * 175,
      };
  }
}

function getNodeColor(node: InvestigationGraphNode) {
  switch (node.type) {
    case "telemetry_event":
      return {
        border: "#60a5fa",
        background: "#172d49",
        accent: "#93c5fd",
      };

    case "incident":
      return {
        border: "#f59e0b",
        background: "#3a2c1c",
        accent: "#fcd34d",
      };

    case "telemetry_metric":
      return node.breached
        ? {
            border: "#f87171",
            background: "#3b2229",
            accent: "#fca5a5",
          }
        : {
            border: "#34d399",
            background: "#17372f",
            accent: "#6ee7b7",
          };

    case "hypothesis":
      return node.supported
        ? {
            border: "#a78bfa",
            background: "#30264b",
            accent: "#c4b5fd",
          }
        : {
            border: "#64748b",
            background: "#263244",
            accent: "#cbd5e1",
          };
  }
}

function getNodeSubtitle(node: InvestigationGraphNode) {
  switch (node.type) {
    case "telemetry_event":
      return "Observed telemetry snapshot";

    case "incident":
      return "Associated incident";

    case "telemetry_metric": {
      const value =
        typeof node.value === "number"
          ? `${node.value.toLocaleString()} ${node.unit ?? ""}`
          : "Value unavailable";

      const threshold =
        typeof node.threshold === "number"
          ? `Threshold: ${node.threshold.toLocaleString()} ${node.unit ?? ""}`
          : "";

      return `${value} | ${threshold}`;
    }

    case "hypothesis": {
      const score =
        typeof node.evidence_score === "number"
          ? `Evidence score: ${Math.round(node.evidence_score * 100)}%`
          : "Evidence score unavailable";

      return `${node.supported ? "Supported" : "Not supported"} | ${score}`;
    }
  }
}

function getEdgeLabel(relationship: string) {
  switch (relationship) {
    case "associated_with":
      return "associated with";

    case "contains_measurement":
      return "measured";

    case "primary_indicator":
      return "primary indicator";

    case "supporting_indicator":
      return "supporting indicator";

    default:
      return relationship.replaceAll("_", " ");
  }
}

function InvestigationGraph({
  investigationId,
}: InvestigationGraphProps) {
  const [graph, setGraph] =
    useState<InvestigationGraphResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchGraph() {
      setLoading(true);
      setError(null);

      try {
        const result = await getInvestigationGraph(
          investigationId
        );

        if (!active) {
          return;
        }

        if (result.investigation_id !== investigationId) {
          throw new Error(
            "The graph returned does not match the selected investigation."
          );
        }

        setGraph(result);
      } catch (err) {
        if (active) {
          setGraph(null);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load the investigation graph."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchGraph();

    return () => {
      active = false;
    };
  }, [investigationId, retryCount]);

  const handleRetry = () => {
    setRetryCount((current) => current + 1);
  };

  if (loading) {
    return (
      <section className="investigation-panel">
        <div className="investigation-panel-title">
          <GitBranch size={20} />
          <h2>Evidence Relationship Graph</h2>
        </div>

        <div
          className="investigation-graph-state"
          role="status"
        >
          <RefreshCw size={22} className="graph-spinner" />
          <p>Loading graph from the backend...</p>
        </div>
      </section>
    );
  }

  if (error || !graph) {
    return (
      <section className="investigation-panel">
        <div className="investigation-panel-title">
          <GitBranch size={20} />
          <h2>Evidence Relationship Graph</h2>
        </div>

        <div
          className="investigation-graph-state graph-error"
          role="alert"
        >
          <AlertTriangle size={24} />
          <p>
            {error ?? "No graph data is available."}
          </p>

          <button
            type="button"
            className="investigation-graph-retry"
            onClick={handleRetry}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </section>
    );
  }

  const positions = new Map<string, GraphPosition>();

  graph.nodes.forEach((node, index) => {
    positions.set(
      node.id,
      getNodePosition(node, index, graph.nodes)
    );
  });

  const hypothesisCount = graph.nodes.filter(
    (node) => node.type === "hypothesis"
  ).length;

  const metricCount = graph.nodes.filter(
    (node) => node.type === "telemetry_metric"
  ).length;

  const svgHeight = Math.max(
    560,
    150 + Math.max(hypothesisCount, metricCount, 1) * 175
  );

  return (
    <section className="investigation-panel investigation-graph-panel">
      <div className="investigation-panel-title">
        <GitBranch size={20} />
        <h2>Evidence Relationship Graph</h2>
      </div>

      <div className="investigation-graph-summary">
        <span>{graph.summary.node_count} Nodes</span>
        <span>{graph.summary.edge_count} Relationships</span>
        <span>
          {graph.summary.supported_hypotheses} Supported hypotheses
        </span>
      </div>

      <div
        className="investigation-graph-scroll"
        role="region"
        aria-label="Scrollable investigation evidence relationship graph"
        tabIndex={0}
      >
        <svg
          className="investigation-graph-svg"
          viewBox={`0 0 ${SVG_WIDTH} ${svgHeight}`}
          width={SVG_WIDTH}
          height={svgHeight}
          role="img"
          aria-label={`Evidence relationship graph for investigation ${investigationId}`}
        >
          <defs>
            <marker
              id="graph-arrow-confirmed"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path
                d="M0,0 L0,6 L6,3 z"
                fill="#60a5fa"
              />
            </marker>

            <marker
              id="graph-arrow-evidence"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path
                d="M0,0 L0,6 L6,3 z"
                fill="#a78bfa"
              />
            </marker>
          </defs>

          {graph.edges.map((edge, index) => {
            const source = positions.get(edge.source);
            const target = positions.get(edge.target);

            if (!source || !target) {
              return null;
            }

            const startX = source.x + NODE_WIDTH;
            const startY = source.y + NODE_HEIGHT / 2;
            const endX = target.x;
            const endY = target.y + NODE_HEIGHT / 2;
            const confirmed = edge.confirmed;
            const color = confirmed ? "#60a5fa" : "#a78bfa";
            const middleX = (startX + endX) / 2;

            return (
              <g key={`${edge.source}-${edge.target}-${index}`}>
                <path
                  d={`M ${startX} ${startY} C ${middleX} ${startY}, ${middleX} ${endY}, ${endX} ${endY}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={confirmed ? 2.5 : 2}
                  strokeDasharray={confirmed ? undefined : "7 6"}
                  markerEnd={
                    confirmed
                      ? "url(#graph-arrow-confirmed)"
                      : "url(#graph-arrow-evidence)"
                  }
                  opacity={0.85}
                />

                <title>
                  {getEdgeLabel(edge.relationship)}.
                  {confirmed
                    ? " Confirmed association."
                    : " Evidence relationship, not confirmed causation."}
                </title>
              </g>
            );
          })}

          {graph.nodes.map((node) => {
            const position = positions.get(node.id);

            if (!position) {
              return null;
            }

            const colors = getNodeColor(node);
            const subtitle = getNodeSubtitle(node);

            return (
              <g key={node.id}>
                <rect
                  x={position.x}
                  y={position.y}
                  width={NODE_WIDTH}
                  height={NODE_HEIGHT}
                  rx={12}
                  fill={colors.background}
                  stroke={colors.border}
                  strokeWidth={1.8}
                />

                <circle
                  cx={position.x + 18}
                  cy={position.y + 22}
                  r={5}
                  fill={colors.accent}
                />

                <text
                  x={position.x + 32}
                  y={position.y + 27}
                  fill={colors.accent}
                  fontSize={11}
                  fontWeight={700}
                >
                  {node.type.replaceAll("_", " ").toUpperCase()}
                </text>

                <text
                  x={position.x + 14}
                  y={position.y + 54}
                  fill="#f8fafc"
                  fontSize={13}
                  fontWeight={700}
                >
                  {node.label.length > 27
                    ? `${node.label.slice(0, 25)}...`
                    : node.label}
                </text>

                <text
                  x={position.x + 14}
                  y={position.y + 77}
                  fill="#cbd5e1"
                  fontSize={10}
                >
                  {subtitle.length > 36
                    ? `${subtitle.slice(0, 34)}...`
                    : subtitle}
                </text>

                {node.type === "telemetry_metric" && (
                  <text
                    x={position.x + 14}
                    y={position.y + 97}
                    fill={colors.accent}
                    fontSize={10}
                    fontWeight={700}
                  >
                    {node.breached
                      ? "THRESHOLD BREACHED"
                      : "WITHIN THRESHOLD"}
                  </text>
                )}

                {node.type === "hypothesis" && (
                  <text
                    x={position.x + 14}
                    y={position.y + 97}
                    fill={colors.accent}
                    fontSize={10}
                    fontWeight={700}
                  >
                    {node.supported
                      ? "SUPPORTED BY EVIDENCE"
                      : "NOT SUPPORTED"}
                  </text>
                )}

                <title>
                  {node.label}
                  {node.details ? `: ${node.details}` : ""}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="investigation-graph-legend">
        <span>
          <i className="graph-legend-dot confirmed" />
          Confirmed association
        </span>
        <span>
          <i className="graph-legend-line evidence" />
          Evidence relationship
        </span>
        <span>
          <i className="graph-legend-dot breached" />
          Threshold breached
        </span>
        <span>
          <i className="graph-legend-dot supported" />
          Supported hypothesis
        </span>
      </div>

      <div className="investigation-graph-disclaimer">
        <AlertTriangle size={18} />
        <p>
          {graph.causation_confirmed
            ? "The backend marks causation as confirmed."
            : "This graph shows telemetry evidence relationships, not confirmed physical causation. Dashed connections represent hypothesis indicators."}
        </p>
      </div>

      <p className="investigation-note">
        Graph generated by the backend for investigation #
        {graph.investigation_id}. Method:{" "}
        {graph.investigation_method === "ai"
          ? "AI investigation"
          : "standard investigation"}.
      </p>
    </section>
  );
}

export default InvestigationGraph;
