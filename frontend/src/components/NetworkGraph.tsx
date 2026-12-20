interface NetworkHub {
  hub_code: string;
  name: string;
  status: string;
}

interface NetworkGraphProps {
  hubs: NetworkHub[];
}

const positions: Record<string, { x: number; y: number }> = {
  DEL01: { x: 300, y: 65 },
  BOM01: { x: 130, y: 160 },
  BLR01: { x: 230, y: 270 },
  MAA01: { x: 450, y: 240 },
};

const connections = [
  ["DEL01", "BOM01"],
  ["DEL01", "MAA01"],
  ["BOM01", "BLR01"],
  ["BLR01", "MAA01"],
  ["BOM01", "MAA01"],
];

function getColor(status: string) {
  switch (status.toUpperCase()) {
    case "OPERATIONAL":
      return "#55d6a0";
    case "WARNING":
      return "#f2c16b";
    case "CRITICAL":
      return "#ff8585";
    default:
      return "#8998ad";
  }
}

function NetworkGraph({ hubs }: NetworkGraphProps) {
  return (
    <section className="panel network-panel">
      <div className="panel-heading">
        <div>
          <h3>Logistics Network</h3>
          <p>Illustrative hub connections</p>
        </div>
        <span className="chart-label">DEMO TOPOLOGY</span>
      </div>

      <svg
        viewBox="0 0 600 340"
        width="100%"
        role="img"
        aria-label="Illustrative logistics network graph"
      >
        {connections.map(([from, to]) => {
          const a = positions[from];
          const b = positions[to];

          if (
            !hubs.some((hub) => hub.hub_code === from) ||
            !hubs.some((hub) => hub.hub_code === to)
          ) {
            return null;
          }

          return (
            <line
              key={`${from}-${to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#526b9d"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
          );
        })}

        {hubs.map((hub) => {
          const position = positions[hub.hub_code];

          if (!position) return null;

          return (
            <g key={hub.hub_code}>
              <title>{`${hub.name}: ${hub.status}`}</title>

              <circle
                cx={position.x}
                cy={position.y}
                r="30"
                fill="#17243a"
                stroke={getColor(hub.status)}
                strokeWidth="2"
              />

              <text
                x={position.x}
                y={position.y + 5}
                fill="#e5eaf3"
                textAnchor="middle"
                fontSize="14"
              >
                {hub.hub_code}
              </text>

              <text
                x={position.x}
                y={position.y + 48}
                fill="#8998ad"
                textAnchor="middle"
                fontSize="12"
              >
                {hub.name}
              </text>
            </g>
          );
        })}
      </svg>

      {hubs.length === 0 && <p>No hub data available.</p>}
    </section>
  );
}

export default NetworkGraph;