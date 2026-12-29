
import { useEffect, useState } from "react";
import {
  Activity,
  Package,
  Clock,
  AlertTriangle,
} from "lucide-react";

import IncidentCard from "../components/IncidentCard";
import DashboardHeader from "../components/DashBoardHeader";
import MetricCard from "../components/MetricCard";
import HubCard from "../components/HubCard";
import TelemetryChart from "../components/TelemetryChart";
import EventTimeline from "../components/EventTimeline";
import NetworkGraph from "../components/NetworkGraph";
import SimulationControls from "../components/SimulationControls";
import AnomalyHistory from "../components/AnomalyHistory";
import TelemetryInput from "../components/TelemetryInput";

import {
  getHubs,
  getEvents,
  getIncidents,
  type Hub,
  type TelemetryEvent,
  type Incident,
} from "../services/api";

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

interface OverviewProps {
  onBusyChange: (busy: boolean) => void;
}

function Overview({ onBusyChange }: OverviewProps) {
  const [hubs, setHubs] = useState<Hub[]>([]);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [mutationBusy, setMutationBusy] = useState(false);

  function handleMutationBusy(busy: boolean) {
    setMutationBusy(busy);
    onBusyChange(busy);
  }
  // Manual refresh
  function refreshDashboard() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  // Fetch dashboard data
  useEffect(() => {
    let active = true;

    Promise.all([
      getHubs(),
      getEvents(),
      getIncidents(),
    ])
      .then(([hubData, eventData, incidentData]) => {
        if (active) {
          setHubs(hubData);
          setEvents(eventData);
          setIncidents(incidentData);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setHubs([]);
          setEvents([]);
          setIncidents([]);

          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch dashboard data."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Sort telemetry from newest to oldest
  const sortedEvents = [...events].sort(
    (a, b) =>
      new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime() ||
      b.id - a.id
  );

  // Select only the latest telemetry for each known hub
  const latestEventsByHub = new Map<number, TelemetryEvent>();
  const knownHubIds = new Set(hubs.map((hub) => hub.id));

  sortedEvents.forEach((event) => {
    if (
      knownHubIds.has(event.hub_id) &&
      !latestEventsByHub.has(event.hub_id)
    ) {
      latestEventsByHub.set(event.hub_id, event);
    }
  });

  const latestEvents = Array.from(
    latestEventsByHub.values()
  );

  // Calculate dashboard metrics
  const averageScanSuccess =
    latestEvents.length > 0
      ? latestEvents.reduce(
          (total, event) => total + event.scan_success_rate,
          0
        ) / latestEvents.length
      : 0;

  const totalThroughput = latestEvents.reduce(
    (total, event) => total + event.processing_rate,
    0
  );

  const totalBacklog = latestEvents.reduce(
    (total, event) => total + event.backlog,
    0
  );

  const hasTelemetry =
    !loading && !error && latestEvents.length > 0;

  const telemetryCoverage =
    `${latestEvents.length}/${hubs.length} hubs reporting`;

  const metrics = [
    {
      title: "Scan Success",
      value: hasTelemetry
        ? `${averageScanSuccess.toFixed(2)}%`
        : "—",
      subtitle: hasTelemetry
        ? `Hub average · ${telemetryCoverage}`
        : "Telemetry unavailable",
      icon: Activity,
    },
    {
      title: "Throughput",
      value: hasTelemetry
        ? totalThroughput.toLocaleString()
        : "—",
      subtitle: hasTelemetry
        ? `Parcels/hour · ${telemetryCoverage}`
        : "Telemetry unavailable",
      icon: Package,
    },
    {
      title: "Backlog",
      value: hasTelemetry
        ? totalBacklog.toLocaleString()
        : "—",
      subtitle: hasTelemetry
        ? `Parcels · ${telemetryCoverage}`
        : "Telemetry unavailable",
      icon: Clock,
    },
    {
      title: "Incidents",
      value:
        loading || error
          ? "—"
          : incidents.length.toString(),
      subtitle: "Total detected incidents",
      icon: AlertTriangle,
    },
  ];

  // Map telemetry to existing timeline component
  const timelineEvents = sortedEvents
    .slice(0, 6)
    .map((event) => {
      const hub = hubs.find(
        (item) => item.id === event.hub_id
      );

      return {
        id: event.id,
        time: formatDate(event.timestamp),
        title: event.is_anomaly
          ? "Anomaly detected"
          : "Telemetry recorded",
        description:
          `${hub?.name ?? `Hub #${event.hub_id}`} · ` +
          `Scan success: ${event.scan_success_rate}% · ` +
          `Processing: ${event.processing_rate} parcels/hr · ` +
          `Backlog: ${event.backlog}`,
      };
    });

  // Display the five most recently detected incidents
  const recentIncidents = [...incidents]
    .sort(
      (a, b) =>
        new Date(b.detected_at).getTime() -
          new Date(a.detected_at).getTime() ||
        b.id - a.id
    )
    .slice(0, 5);

  return (
    <div className="overview-page" id="overview">
      <DashboardHeader
        loading={loading}
        error={error}
        onRefresh={refreshDashboard}
      />

      {loading && (
        <p role="status">Loading network dashboard...</p>
      )}

      {error && (
        <p className="error-message" role="alert">
          Dashboard data unavailable: {error}.
          Use Refresh to try again.
        </p>
      )}

      <section className="metrics-grid">
        {metrics.map((metric) => (
          <MetricCard key={metric.title} {...metric} />
        ))}
      </section>
      <SimulationControls
        onSimulationComplete={refreshDashboard}
        onBusyChange={handleMutationBusy}
        disabled={loading || mutationBusy}
      />
      <TelemetryInput
        hubs={hubs}
        onTelemetryRecorded={refreshDashboard}
        onBusyChange={handleMutationBusy}
        disabled={loading || mutationBusy || Boolean(error)}
      />

      {!loading && !error && (
        <>
          {/* Network hubs */}
          <section
            className="section-block"
            id="network-hubs"
          >
            <div className="section-title">
              <h2>Network Hubs</h2>
              <span>BACKEND DATA</span>
            </div>

            {hubs.length === 0 ? (
              <p>No hubs returned by the backend.</p>
            ) : (
              <div className="hub-grid">
                {hubs.map((hub) => (
                  <HubCard key={hub.id} hub={hub} />
                ))}
              </div>
            )}
          </section>

          {/* Network visualization */}
          {hubs.length > 0 && (
            <div className="network-section">
              <NetworkGraph hubs={hubs} />
            </div>
          )}

          {/* Telemetry and event timeline */}
          <section className="dashboard-grid">
            <TelemetryChart events={events} hubs={hubs} />

            {timelineEvents.length > 0 ? (
              <EventTimeline events={timelineEvents} />
            ) : (
              <section
                className="section-block"
                id="event-timeline"
              >
                <div className="section-title">
                  <h2>Event Timeline</h2>
                  <span>BACKEND DATA</span>
                </div>
                <p>No telemetry events available.</p>
              </section>
            )}
          </section>
          <AnomalyHistory
            hubs={hubs}
            refreshKey={refreshKey}
          />
          {/* Recent incidents */}
          <section
            className="section-block"
            id="incidents"
          >
            <div className="section-title">
              <h2>Recent Incidents</h2>
              <span>BACKEND DATA</span>
            </div>

            {recentIncidents.length === 0 ? (
              <p>No incidents detected.</p>
            ) : (
              <div className="incident-list">
                {recentIncidents.map((incident) => (
                  <IncidentCard
                    key={incident.id}
                    title={incident.title}
                    hub={incident.hub_code}
                    severity={
                      incident.severity.charAt(0).toUpperCase() +
                      incident.severity.slice(1)
                    }
                    time={formatDate(incident.detected_at)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default Overview;
