import {
  Activity,
  Wifi,
  WifiOff,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

interface DashboardHeaderProps {
  loading: boolean;
  error: string;
  onRefresh: () => void;
}

function DashboardHeader({
  loading,
  error,
  onRefresh,
}: DashboardHeaderProps) {
  const status = loading
    ? "connecting"
    : error
      ? "disconnected"
      : "connected";

  return (
    <header className="dashboard-header">
      <div>
        <div className="eyebrow">
          <Activity size={15} />
          NETWORK OVERVIEW
        </div>

        <h1>Operations Dashboard</h1>
        <p>Local synthetic logistics network prototype</p>
      </div>

      <div className="header-actions">
        <div
          className={`header-status ${status}`}
          role="status"
        >
          <span className="connection-dot" />

          {loading ? (
            <LoaderCircle size={16} />
          ) : error ? (
            <WifiOff size={16} />
          ) : (
            <Wifi size={16} />
          )}

          <span>
            {loading
              ? "Connecting..."
              : error
                ? "Backend Disconnected"
                : "Backend Connected"}
          </span>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "spinning" : ""}
          />

          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>
    </header>
  );
}

export default DashboardHeader;