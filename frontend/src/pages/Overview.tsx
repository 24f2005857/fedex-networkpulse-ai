
import { useEffect, useState } from "react";
import {
  Activity,
  Package,
  Clock,
  AlertTriangle,
} from "lucide-react";

import IncidentCard from "../components/IncidentCard";
import Sidebar from "../components/Sidebar";
import DashboardHeader from "../components/DashBoardHeader";
import MetricCard from "../components/MetricCard";
import HubCard from "../components/HubCard";
import TelemetryChart from "../components/TelemetryChart";
import EventTimeline from "../components/EventTimeline";
import NetworkGraph from "../components/NetworkGraph";

import {
  mockHubs,
  mockMetrics,
  mockEvents,
  mockIncidents,
} from "../data/mockdata";

import { getHubs, type Hub } from "../services/api";

function Overview() {
  const [hubs, setHubs] = useState<Hub[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Manual refresh
  async function fetchHubs() {
    setLoading(true);
    setError("");

    try {
      const data = await getHubs();
      setHubs(data);
    } catch (err) {
      setHubs([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to fetch hubs"
      );
    } finally {
      setLoading(false);
    }
  }

  // Initial backend data fetching
  useEffect(() => {
    let active = true;

    getHubs()
      .then((data) => {
        if (active) {
          setHubs(data);
        }
      })
      .catch((err) => {
        if (active) {
          setHubs([]);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch hubs"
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
  }, []);

  const displayedHubs = error ? mockHubs : hubs;

  const metrics = [
    {
      title: "Scan Success",
      value: mockMetrics.scanSuccess,
      subtitle: "Synthetic demo metric",
      icon: Activity,
    },
    {
      title: "Throughput",
      value: mockMetrics.throughput,
      subtitle: "Synthetic demo metric",
      icon: Package,
    },
    {
      title: "Backlog",
      value: mockMetrics.backlog,
      subtitle: "Synthetic demo metric",
      icon: Clock,
    },
    {
      title: "Incidents",
      value: mockMetrics.incidents,
      subtitle: "Synthetic demo metric",
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content" id="overview">
        <DashboardHeader
          loading={loading}
          error={error}
          onRefresh={fetchHubs}
        />

        {loading && <p>Loading network hubs...</p>}

        {error && (
          <p className="error-message">
            Backend unavailable: {error}.
            Showing synthetic demo hub data.
          </p>
        )}

        {!loading && !error && hubs.length === 0 && (
          <p>No hubs returned by the backend.</p>
        )}

        <section className="metrics-grid">
          {metrics.map((metric) => (
            <MetricCard key={metric.title} {...metric} />
          ))}
        </section>

        <section className="section-block" id="network-hubs">
          <div className="section-title">
            <h2>Network Hubs</h2>
            <span>
              {loading
                ? "LOADING"
                : error
                ? "DEMO DATA"
                : "BACKEND DATA"}
            </span>
          </div>

          <div className="hub-grid">
            {displayedHubs.map((hub) => (
              <HubCard key={hub.id} hub={hub} />
            ))}
          </div>
        </section>

        <div className="network-section">
          <NetworkGraph hubs={displayedHubs} />
        </div>

        <section className="dashboard-grid">
          <TelemetryChart />
          <EventTimeline events={mockEvents} />
        </section>

        <section className="section-block" id="incidents">
          <div className="section-title">
            <h2>Recent Incidents</h2>
            <span>DEMO DATA</span>
          </div>

          <div className="incident-list">
            {mockIncidents.map((incident) => (
              <IncidentCard
                key={incident.title}
                {...incident}
              />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default Overview;
