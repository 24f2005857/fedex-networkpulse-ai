
interface StatusBadgeProps {
  status: string;
}

function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toUpperCase();

  const styles: Record<string, string> = {
    OPERATIONAL: "status-operational",
    WARNING: "status-warning",
    CRITICAL: "status-critical",
    OFFLINE: "status-offline",
  };

  return (
    <span className={`status-badge ${styles[normalized] || "status-offline"}`}>
      <span className="status-dot" />
      {normalized}
    </span>
  );
}

export default StatusBadge;
