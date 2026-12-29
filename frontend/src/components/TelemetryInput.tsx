import { useRef, useState, type FormEvent } from "react";
import { Activity, Send } from "lucide-react";

import {
  ingestTelemetry,
  type Hub,
  type TelemetryIngestionResponse,
} from "../services/api";

import "./TelemetryInput.css";

interface Props {
  hubs: Hub[];
  onTelemetryRecorded: () => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}

function TelemetryInput({
  hubs,
  onTelemetryRecorded,
  onBusyChange,
  disabled = false,
}: Props) {
  const [hubId, setHubId] = useState("");
  const [scan, setScan] = useState("");
  const [processing, setProcessing] = useState("");
  const [backlog, setBacklog] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [result, setResult] =
    useState<TelemetryIngestionResponse | null>(null);

  const pending = useRef(false);
  const locked = disabled || submitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (locked || pending.current) return;

    if (
      !hubId ||
      !scan.trim() ||
      !processing.trim() ||
      !backlog.trim()
    ) {
      setError("Complete all telemetry fields.");
      return;
    }

    const reading = {
      scan_success_rate: Number(scan),
      processing_rate: Number(processing),
      backlog: Number(backlog),
    };

    const confirmed = window.confirm(
      "Submit this synthetic telemetry reading?\n\n" +
      "The backend may record an anomaly or create " +
      "an incident. No remediation will be executed."
    );

    if (!confirmed) return;

    pending.current = true;
    setSubmitting(true);
    onBusyChange(true);

    setError("");
    setResult(null);

    try {
      const response = await ingestTelemetry(
        Number(hubId),
        reading
      );

      setResult(response);
      onTelemetryRecorded();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit telemetry."
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
      onBusyChange(false);
    }
  }

  return (
    <section className="section-block telemetry-input">
      <div className="telemetry-input-header">
        <Activity size={22} />
        <h2>Synthetic Telemetry Input</h2>
      </div>

      <p>
        Submit a synthetic reading to test anomaly
        detection and incident lifecycle handling.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="telemetry-input-grid">
          <label>
            Distribution Hub

            <select
              required
              disabled={locked}
              value={hubId}
              onChange={(event) =>
                setHubId(event.target.value)
              }
            >
              <option value="">Select a hub</option>

              {hubs.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.hub_code} - {hub.city}
                </option>
              ))}
            </select>
          </label>

          <label>
            Scan Success Rate (%)

            <input
              type="number"
              required
              min="0"
              max="100"
              step="any"
              placeholder="98.6"
              disabled={locked}
              value={scan}
              onChange={(event) =>
                setScan(event.target.value)
              }
            />
          </label>

          <label>
            Processing Rate (parcels/hour)

            <input
              type="number"
              required
              min="0"
              step="any"
              placeholder="1250"
              disabled={locked}
              value={processing}
              onChange={(event) =>
                setProcessing(event.target.value)
              }
            />
          </label>

          <label>
            Parcel Backlog

            <input
              type="number"
              required
              min="0"
              step="1"
              placeholder="120"
              disabled={locked}
              value={backlog}
              onChange={(event) =>
                setBacklog(event.target.value)
              }
            />
          </label>
        </div>

        <button
          type="submit"
          className="incident-view-button"
          disabled={locked || hubs.length === 0}
        >
          <Send size={16} />

          {submitting
            ? "Submitting..."
            : "Submit Synthetic Telemetry"}
        </button>
      </form>

      {error && (
        <p className="telemetry-input-error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="telemetry-input-result" role="status">
          <strong>{result.message}</strong>

          <p>Telemetry Event: #{result.event.id}</p>

          <p>
            Anomaly Detected:{" "}
            {result.anomaly_detected ? "Yes" : "No"}
          </p>

          <p>
            New Incident Created:{" "}
            {result.incident_created ? "Yes" : "No"}
          </p>

          {result.incident_id !== null && (
            <p>Incident: #{result.incident_id}</p>
          )}
        </div>
      )}
    </section>
  );
}

export default TelemetryInput;