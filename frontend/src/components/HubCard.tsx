import { MapPin } from "lucide-react";
import StatusBadge from "./StatusBadge";

interface HubCardProps {
  hub: {
    id: number;
    hub_code: string;
    name: string;
    city: string;
    state: string;
    country: string;
    status: string;
  };
}

function HubCard({ hub }: HubCardProps) {
  return (
    <div className="hub-card">
      <div className="hub-card-header">
        <div>
          <span>{hub.hub_code}</span>
          <h3>{hub.name}</h3>
        </div>
        <StatusBadge status={hub.status} />
      </div>

      <p>
        <MapPin size={15} />
        {hub.city}, {hub.state}, {hub.country}
      </p>
    </div>
  );
}

export default HubCard;