import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import {
  getAnomalyEvents,
  type AnomalyEvent,
  type Hub,
} from "../services/api";

import "./AnomalyHistory.css";

interface Props {
  hubs: Hub[];
  refreshKey?: number;
}

interface HistoryResult {
  key: string;
  events: AnomalyEvent[];
  error: string;
}

const PAGE_SIZE = 20;

function AnomalyHistory({
  hubs,
  refreshKey = 0,
}: Props) {
  const [hubId, setHubId] = useState("");
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [result, setResult] =
    useState<HistoryResult | null>(null);

  const requestKey =
    `${hubId}:${offset}:${retry}:${refreshKey}`;

  const loading = result?.key !== requestKey;

  const events = loading
    ? []
    : result?.events ?? [];

  const error = loading
    ? ""
    : result?.error ?? "";

  useEffect(() => {
    const controller = new AbortController();

    getAnomalyEvents(
      {
        hub_id: hubId ? Number(hubId) : undefined,
        limit: PAGE_SIZE,
        offset,
      },
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            events: data,
            error: "",
          });
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            events: [],
            error:
              err instanceof Error
                ? err.message
                : "Unable to load anomaly history.",
          });
        }
      });

    return () => controller.abort();
  }, [hubId, offset, requestKey]);

  return (
    <section
      className="section-block anomaly-history"
      id="anomaly-history"
    >
      <div className="anomaly-header">
        <div>
          <h2>
            <Activity size={20} />
            Anomaly History
          </h2>
          <p>
            Recorded anomalies and incident
            lifecycle events.
          </p>
        </div>

        <div className="anomaly-controls">
          <select
            aria-label="Filter anomaly history by hub"
            value={hubId}
            onChange={(event) => {
              setHubId(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All hubs</option>

            {hubs.map((hub) => (
              <option
                key={hub.id}
                value={hub.id}
              >
                {hub.hub_code}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              setRetry((value) => value + 1)
            }
          >
            <RefreshCw
              size={16}
              className={loading ? "spinning" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <p role="status">
          Loading anomaly history...
        </p>
      )}

      {error && (
        <div
          className="anomaly-error"
          role="alert"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() =>
              setRetry((value) => value + 1)
            }
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="anomaly-empty">
          No anomaly history has been recorded
          for this selection.
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="anomaly-list">
          {events.map((event) => (
            <article
              className="anomaly-record"
              key={event.id}
            >
              <div className="anomaly-record-header">
                <strong>
                  {event.category_label ??
                    event.event_type.replaceAll("_", " ")}
                </strong>

                {event.severity && (
                  <span
                    className="anomaly-severity"
                    data-severity={event.severity}
                  >
                    {event.severity}
                  </span>
                )}
              </div>

              <p>{event.summary}</p>

              <div className="anomaly-meta">
                <span>Hub: {event.hub_code}</span>

                {event.incident_id !== null && (
                  <span>
                    Incident #{event.incident_id}
                  </span>
                )}

                <time dateTime={event.created_at}>
                  {new Date(
                    event.created_at
                  ).toLocaleString()}
                </time>
              </div>

              {event.breached_metrics.length > 0 && (
                <div className="anomaly-metrics">
                  {event.breached_metrics.map(
                    (metric, index) => (
                      <span key={index}>
                        {typeof metric === "string"
                          ? metric.replaceAll("_", " ")
                          : JSON.stringify(metric)}
                      </span>
                    )
                  )}
                </div>
              )}

              {Object.keys(event.metric_values).length > 0 && (
                <details>
                  <summary>Telemetry measurements</summary>
                  <pre>
                    {JSON.stringify(
                      event.metric_values,
                      null,
                      2
                    )}
                  </pre>
                </details>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="anomaly-pagination">
        <button
          type="button"
          disabled={offset === 0 || loading}
          onClick={() =>
            setOffset((value) =>
              Math.max(0, value - PAGE_SIZE)
            )
          }
        >
          Previous
        </button>

        <span>Page {offset / PAGE_SIZE + 1}</span>

        <button
          type="button"
          disabled={
            loading ||
            Boolean(error) ||
            events.length < PAGE_SIZE
          }
          onClick={() =>
            setOffset((value) => value + PAGE_SIZE)
          }
        >
          Next
        </button>
      </div>
    </section>
  );
}

export default AnomalyHistory;