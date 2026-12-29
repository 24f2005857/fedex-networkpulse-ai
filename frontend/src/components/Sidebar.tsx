import { useEffect, useState } from "react";

import {
  Activity,
  LayoutDashboard,
  Map,
  AlertTriangle,
  BrainCircuit,
  Clock3,
  Network,
  ShieldCheck,
} from "lucide-react";

import type { Page } from "../App";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  disabled?: boolean;
}

const navigation = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    target: "overview",
  },
  {
    label: "Network Hubs",
    icon: Map,
    target: "network-hubs",
  },
  {
    label: "Telemetry",
    icon: Activity,
    target: "telemetry",
  },
  {
    label: "Incidents",
    icon: AlertTriangle,
    target: "incidents-page",
  },
  {
    label: "Investigations",
    icon: BrainCircuit,
    target: "investigations-page",
  },
  {
    label: "Approval Center",
    icon: ShieldCheck,
    target: "approval-center-page",
  },
  {
    label: "Event Timeline",
    icon: Clock3,
    target: "event-timeline",
  },
];

function Sidebar({
  currentPage,
  onNavigate,
  disabled = false,
}: SidebarProps) {
  const [active, setActive] = useState("Overview");

  const [pendingTarget, setPendingTarget] =
    useState("overview");

  useEffect(() => {
    const target =
      currentPage === "incidents"
        ? "incidents-page"
        : currentPage === "investigations"
          ? "investigations-page"
          : currentPage === "approvals"
            ? "approval-center-page"
            : pendingTarget;

    const element = document.getElementById(target);

    if (element) {
      element.scrollIntoView({ block: "start" });
    } else if (currentPage !== "overview") {
      window.scrollTo(0, 0);
    }
  }, [currentPage, pendingTarget]);

  function handleNavigation(
    label: string,
    target: string
  ) {
    if (disabled) return;

    setActive(label);

    if (label === "Incidents") {
      onNavigate("incidents");

      document
        .getElementById(target)
        ?.scrollIntoView({ block: "start" });

      return;
    }

    if (label === "Investigations") {
      onNavigate("investigations");

      document
        .getElementById(target)
        ?.scrollIntoView({ block: "start" });

      return;
    }

    if (label === "Approval Center") {
      onNavigate("approvals");

      document
        .getElementById(target)
        ?.scrollIntoView({ block: "start" });

      return;
    }

    setPendingTarget(target);

    if (currentPage !== "overview") {
      onNavigate("overview");
    } else {
      document
        .getElementById(target)
        ?.scrollIntoView({ block: "start" });
    }
  }

  const activeLabel =
    currentPage === "incidents"
      ? "Incidents"
      : currentPage === "investigations"
        ? "Investigations"
        : currentPage === "approvals"
          ? "Approval Center"
          : active;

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

      <div className="nav-section">
        WORKSPACE
      </div>

      <nav
        className="navigation"
        aria-label="Main navigation"
      >
        {navigation.map(({ label, icon: Icon, target }) => (
          <button
            key={label}
            type="button"
            className={`nav-item ${
              activeLabel === label ? "active" : ""
            }`}
            onClick={() =>
              handleNavigation(label, target)
            }
            disabled={disabled}
            aria-current={
              activeLabel === label
                ? "location"
                : undefined
            }
          >
            <Icon size={19} />
            <span>{label}</span>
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