
import {
  Activity,
  Database,
  GitCompare,
  FileText,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

type InvestigationMethod = "standard" | "ai";

interface AgentActivityProps {
  method: InvestigationMethod;
  status: string;
}

const aiStages = [
  {
    name: "Evidence Agent",
    description:
      "Extracts structured evidence from source telemetry.",
    icon: Database,
  },
  {
    name: "Hypothesis Agent",
    description:
      "Evaluates possible contributing causes using telemetry thresholds.",
    icon: GitCompare,
  },
  {
    name: "Diagnosis Agent",
    description:
      "Generates an evidence-grounded explanation using Ollama.",
    icon: FileText,
  },
];

const standardStages = [
  {
    name: "Evidence Collection",
    description:
      "Collects source telemetry and available historical baselines.",
    icon: Database,
  },
  {
    name: "Hypothesis Evaluation",
    description:
      "Evaluates configured operational hypotheses using backend rules.",
    icon: GitCompare,
  },
  {
    name: "Diagnosis Generation",
    description:
      "Selects a supported hypothesis or returns an inconclusive finding.",
    icon: FileText,
  },
];

function AgentActivity({
  method,
  status,
}: AgentActivityProps) {
  const normalizedStatus = status.toLowerCase();

  const completed = normalizedStatus === "completed";
  const running = normalizedStatus === "running";
  const failed = normalizedStatus === "failed";

  const stages =
    method === "ai" ? aiStages : standardStages;

  const workflowStatus = completed
    ? "Completed"
    : running
      ? "Running"
      : failed
        ? "Failed"
        : "Unknown";

  const stageStatus = completed
    ? "Completed (inferred)"
    : "Execution unconfirmed";

  return (
    <section className="investigation-panel agent-activity-panel">
      <div className="investigation-panel-title">
        <Activity size={20} />

        <h2>
          {method === "ai"
            ? "Agent Activity"
            : "Standard Investigation Workflow"}
        </h2>
      </div>

      <div
        className={`agent-workflow-status ${
          completed
            ? "completed"
            : running
              ? "running"
              : failed
                ? "failed"
                : "unknown"
        }`}
        role="status"
      >
        {completed ? (
          <CheckCircle2 size={18} />
        ) : running ? (
          <LoaderCircle
            size={18}
            className="spinning"
          />
        ) : failed ? (
          <AlertTriangle size={18} />
        ) : (
          <Clock3 size={18} />
        )}

        <strong>Workflow: {workflowStatus}</strong>
      </div>

      <div className="investigation-activity-list">
        {stages.map((stage, index) => {
          const StageIcon = stage.icon;

          return (
            <div
              className="investigation-activity-item"
              key={stage.name}
            >
              <div
                className={`activity-check agent-stage-icon ${
                  completed ? "completed" : "unconfirmed"
                }`}
              >
                {completed ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <StageIcon size={18} />
                )}
              </div>

              <div className="activity-information">
                <span>Stage {index + 1}</span>

                <h3>{stage.name}</h3>

                <p>{stage.description}</p>

                <span
                  className={`agent-stage-status ${
                    completed
                      ? "completed"
                      : "unconfirmed"
                  }`}
                >
                  {stageStatus}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="investigation-note">
        {method === "ai"
          ? "AI workflow uses the Evidence, Hypothesis and Diagnosis agents."
          : "Standard investigation uses deterministic backend rules, not the AI agent graph."}
      </p>

      <p className="investigation-note">
        {completed
          ? "Stage completion is inferred from the completed backend report. Individual execution logs and timestamps are not available."
          : failed
            ? "The investigation request failed. The API does not identify which individual stage failed."
            : "Individual stage progress is not exposed by the backend. Stage completion cannot be confirmed until a successful report is received."}
      </p>
    </section>
  );
}

export default AgentActivity;
