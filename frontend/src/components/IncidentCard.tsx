import { AlertTriangle } from "lucide-react";

interface IncidentCardProps {
  title: string;
  hub: string;
  severity: string;
  time: string;
}

function IncidentCard({
  title,
  hub,
  severity,
  time,
}: IncidentCardProps) {
  return (
    <div className="incident-card">
      <div className="incident-icon">
        <AlertTriangle size={18} />
      </div>

      <div className="incident-details">
        <h4>{title}</h4>
        <p>{hub} · {time}</p>
      </div>

      <span className={`severity-badge ${severity.toLowerCase()}`}>
        {severity}
      </span>
    </div>
  );
}

export default IncidentCard;