import { useState } from "react";
import {
  Activity,
  LayoutDashboard,
  Map,
  AlertTriangle,
  BrainCircuit,
  Clock3,
  Network,
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, target: "overview" },
  { label: "Network Hubs", icon: Map, target: "network-hubs" },
  { label: "Live Telemetry", icon: Activity, target: "telemetry" },
  { label: "Incidents", icon: AlertTriangle, target: "incidents" },
  { label: "Investigations", icon: BrainCircuit, target: "" },
  { label: "Event Timeline", icon: Clock3, target: "event-timeline" },
];

function Sidebar() {
  const [active, setActive] = useState("Overview");

  function handleNavigation(label: string, target: string) {
    const section = document.getElementById(target);

    if (section) {
      setActive(label);
      section.scrollIntoView({ block: "start" });
    }
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Network size={24} />
        </div>

        <div>
          <h2>NetworkPulse</h2>
          <span>AI OPERATIONS</span>
        </div>
      </div>

      <div className="nav-section">WORKSPACE</div>

      <nav className="navigation" aria-label="Main navigation">
        {navigation.map(({ label, icon: Icon, target }) => (
          <button
            key={label}
            type="button"
            className={`nav-item ${active === label ? "active" : ""}`}
            onClick={() => handleNavigation(label, target)}
            disabled={!target}
            aria-current={active === label ? "location" : undefined}
          >
            <Icon size={19} />
            <span>{label}</span>

            {!target && (
              <small className="coming-soon">Soon</small>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="footer-indicator" />
        <div>
          <strong>Prototype environment</strong>
          <span>Local synthetic network</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;