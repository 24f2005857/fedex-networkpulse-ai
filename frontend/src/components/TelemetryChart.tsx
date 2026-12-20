import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const telemetryData = [
  { time: "08:00", scans: 120 },
  { time: "09:00", scans: 180 },
  { time: "10:00", scans: 150 },
  { time: "11:00", scans: 240 },
  { time: "12:00", scans: 210 },
  { time: "13:00", scans: 290 },
  { time: "14:00", scans: 260 },
];

function TelemetryChart() {
  return (
    <section className="panel telemetry-panel" id="telemetry">
      <div className="panel-heading">
        <div>
          <h3>Network Scan Activity</h3>
          <p>Hourly scan volume · Synthetic demo data</p>
        </div>
        <span className="chart-label">TODAY</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={telemetryData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#263449" />
            <XAxis dataKey="time" stroke="#8290a5" />
            <YAxis stroke="#8290a5" />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="scans"
              stroke="#8b9cff"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default TelemetryChart;