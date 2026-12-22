
import { useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type {
  Hub,
  TelemetryEvent,
} from "../services/api";

interface TelemetryChartProps {
  events: TelemetryEvent[];
  hubs: Hub[];
}

type Metric =
  | "scan_success_rate"
  | "processing_rate"
  | "backlog";

const metricConfig = {
  scan_success_rate: {
    label: "Scan Success",
    unit: "%",
  },
  processing_rate: {
    label: "Processing Rate",
    unit: " parcels/hr",
  },
  backlog: {
    label: "Backlog",
    unit: " parcels",
  },
};

function TelemetryChart({
  events,
  hubs,
}: TelemetryChartProps) {
  const [metric, setMetric] =
    useState<Metric>("scan_success_rate");

  const chartData = hubs.flatMap((hub) => {
    const latestEvent = events
      .filter((event) => event.hub_id === hub.id)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime() ||
          b.id - a.id
      )[0];

    if (!latestEvent) {
      return [];
    }

    return [
      {
        hub: hub.hub_code,
        scan_success_rate: latestEvent.scan_success_rate,
        processing_rate: latestEvent.processing_rate,
        backlog: latestEvent.backlog,
        is_anomaly: latestEvent.is_anomaly,
      },
    ];
  });

  return (
    <section
      className="panel telemetry-panel"
      id="telemetry"
    >
      <div className="panel-heading">
        <div>
          <h3>Network Telemetry</h3>
          <p>Latest recorded performance by hub</p>
        </div>

        <span className="chart-label">
          BACKEND DATA
        </span>
      </div>

      {/* Metric selection */}
      <div className="telemetry-controls">
        <select
          className="severity-filter"
          aria-label="Select telemetry metric"
          value={metric}
          onChange={(event) =>
            setMetric(event.target.value as Metric)
          }
        >
          <option value="scan_success_rate">
            Scan Success Rate
          </option>

          <option value="processing_rate">
            Processing Rate
          </option>

          <option value="backlog">
            Package Backlog
          </option>
        </select>
      </div>

      {/* Telemetry chart */}
      {chartData.length === 0 ? (
        <div className="incident-empty">
          No telemetry records available.
        </div>
      ) : (
        <>
          <div
            className="chart-container"
            role="img"
            aria-label={`${metricConfig[metric].label} comparison across network hubs`}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <BarChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 10,
                  left: 0,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#263449"
                  vertical={false}
                />

                <XAxis
                  dataKey="hub"
                  stroke="#8290a5"
                  tick={{ fontSize: 11 }}
                />

                <YAxis
                  stroke="#8290a5"
                  tick={{ fontSize: 11 }}
                  domain={
                    metric === "scan_success_rate"
                      ? [0, 100]
                      : [0, "auto"]
                  }
                  unit={
                    metric === "scan_success_rate"
                      ? "%"
                      : ""
                  }
                />

                <Tooltip
                  cursor={{
                    fill: "rgba(148, 163, 184, 0.08)",
                  }}
                  contentStyle={{
                    backgroundColor: "#131f32",
                    border: "1px solid #334155",
                    borderRadius: "8px",
                    color: "#e2e8f0",
                  }}
                  labelStyle={{
                    color: "#e2e8f0",
                  }}
                  itemStyle={{
                    color: "#e2e8f0",
                  }}
                />

                <Bar
                  dataKey={metric}
                  name={metricConfig[metric].label}
                  unit={metricConfig[metric].unit}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={55}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.hub}
                      fill={
                        entry.is_anomaly
                          ? "#ef4444"
                          : "#8b9cff"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart legend */}
          <div className="telemetry-legend">
            <span>
              <i className="telemetry-dot normal" />
              Normal
            </span>

            <span>
              <i className="telemetry-dot anomaly" />
              Anomaly
            </span>
          </div>

          <p className="telemetry-note">
            {chartData.length}/{hubs.length} hubs reporting
            {" · "}Latest recorded telemetry
          </p>

          {/* Accessible numerical summary */}
          <div className="telemetry-values">
            {chartData.map((entry) => (
              <p key={entry.hub}>
                {entry.hub}: {entry[metric]}
                {metricConfig[metric].unit}
                {" · "}
                {entry.is_anomaly ? "Anomaly" : "Normal"}
              </p>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default TelemetryChart;
