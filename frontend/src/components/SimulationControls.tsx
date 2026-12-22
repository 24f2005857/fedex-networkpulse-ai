
import { useRef, useState } from "react";

import {
  Activity,
  AlertTriangle,
  SlidersHorizontal,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import {
  runSimulation,
  type ScenarioName,
  type SimulationResponse,
} from "../services/api";

interface SimulationControlsProps {
  onSimulationComplete: () => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}

function SimulationControls({
  onSimulationComplete,
  onBusyChange,
  disabled = false,
}: SimulationControlsProps) {
  const [runningScenario, setRunningScenario] =
    useState<ScenarioName | null>(null);

  const [result, setResult] =
    useState<SimulationResponse | null>(null);

  const [error, setError] = useState("");

  const requestPending = useRef(false);

  const running = runningScenario !== null;

  async function handleSimulation(
    scenario: ScenarioName
  ) {
    if (disabled || requestPending.current) {
      return;
    }

    requestPending.current = true;
    onBusyChange(true);

    setRunningScenario(scenario);
    setResult(null);
    setError("");

    try {
      const response = await runSimulation(scenario);

      setResult(response);

      // Refresh dashboard data after simulation
      onSimulationComplete();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to execute simulation."
      );
    } finally {
    requestPending.current = false;
    onBusyChange(false);
    setRunningScenario(null);
    }
  }

  return (
    <section
      className="simulation-panel"
      id="simulation-controls"
      aria-busy={running}
    >
      <div className="simulation-header">
        <div className="simulation-heading">
          <SlidersHorizontal size={24} />

          <div>
            <h2>Simulation Control</h2>

            <p>
              Generate synthetic logistics network telemetry.
            </p>
          </div>
        </div>

        <span className="demo-label">
          LOCAL SIMULATION
        </span>
      </div>

      <div className="simulation-grid">

        {/* Normal scenario */}

        <div className="simulation-card normal">
          <Activity size={26} />

          <h3>Normal Operations</h3>

          <p>
            Generate telemetry representing normal
            logistics hub operations.
          </p>

          <button
            type="button"
            className="simulation-button normal"
            disabled={running || disabled}
            onClick={() => handleSimulation("normal")}
          >
            {runningScenario === "normal" ? (
              <LoaderCircle size={18} />
            ) : (
              <Activity size={18} />
            )}

            {runningScenario === "normal"
              ? "Running Scenario..."
              : "Run Normal Scenario"}
          </button>
        </div>

        {/* Scanning failure scenario */}

        <div className="simulation-card failure">
          <AlertTriangle size={26} />

          <h3>Scanning Failure</h3>

          <p>
            Generate abnormal scanning performance,
            reduced throughput and increased parcel backlog.
          </p>

          <button
            type="button"
            className="simulation-button failure"
            disabled={running || disabled}
            onClick={() =>
              handleSimulation("scanning_failure")
            }
          >
            {runningScenario === "scanning_failure" ? (
              <LoaderCircle size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}

            {runningScenario === "scanning_failure"
              ? "Running Scenario..."
              : "Run Failure Scenario"}
          </button>
        </div>
      </div>

      {/* Loading state */}

      {running && (
        <p className="simulation-note" role="status">
          Simulation in progress. Please wait...
        </p>
      )}

      {/* Error state */}

      {error && (
        <div className="investigation-error" role="alert">
          <AlertTriangle size={20} />

          <div>
            <strong>Simulation failed</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Simulation response */}

      {result && (
        <div className="simulation-result" role="status">
          <div className="simulation-result-heading">
            <CheckCircle2 size={22} />
            <h3>Simulation Response Received</h3>
          </div>

          <p>{result.message}</p>

          <div className="simulation-result-grid">
            <div>
              <span>Generated Events</span>
              <strong>{result.generated_events}</strong>
            </div>

            <div>
              <span>New Incidents Created</span>
              <strong>{result.incidents_created}</strong>
            </div>
          </div>

          <p>
            Scenario:{" "}
            {result.scenario_name.replace(/_/g, " ")}
          </p>

          <p className="simulation-run-id">
            Run ID: {result.run_id}
          </p>

          {result.incidents_created === 0 && (
            <p className="simulation-note">
              No new incidents were created.
              Existing incidents may still be present.
            </p>
          )}
        </div>
      )}

      <p className="simulation-note">
        This simulation uses synthetic data only.
        It is not connected to FedEx internal systems.
      </p>
    </section>
  );
}

export default SimulationControls;
