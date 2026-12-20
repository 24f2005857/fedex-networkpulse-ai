
export interface Hub {
  id: number;
  hub_code: string;
  name: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  status: string;
}

export const mockHubs: Hub[] = [
  {
    id: 1,
    hub_code: "MAA01",
    name: "Chennai Hub",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    timezone: "Asia/Kolkata",
    status: "OPERATIONAL",
  },
  {
    id: 2,
    hub_code: "BLR01",
    name: "Bengaluru Hub",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    timezone: "Asia/Kolkata",
    status: "OPERATIONAL",
  },
  {
    id: 3,
    hub_code: "BOM01",
    name: "Mumbai Hub",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    timezone: "Asia/Kolkata",
    status: "WARNING",
  },
  {
    id: 4,
    hub_code: "DEL01",
    name: "Delhi Hub",
    city: "Delhi",
    state: "Delhi",
    country: "India",
    timezone: "Asia/Kolkata",
    status: "OPERATIONAL",
  },
];

export const mockMetrics = {
  scanSuccess: "98.6%",
  throughput: "12,450",
  backlog: "1,284",
  incidents: "03",
};

export const mockEvents = [
  {
    id: 1,
    time: "10:42",
    title: "Hub scan completed",
    description: "Chennai Hub · Synthetic demo event",
  },
  {
    id: 2,
    time: "10:35",
    title: "Backlog threshold warning",
    description: "Mumbai Hub · Synthetic demo event",
  },
  {
    id: 3,
    time: "10:28",
    title: "Transport arrival recorded",
    description: "Bengaluru Hub · Synthetic demo event",
  },
];
export const mockIncidents = [
  {
    title: "Backlog threshold exceeded",
    hub: "Mumbai Hub",
    severity: "High",
    time: "10:35",
  },
  {
    title: "Delayed package processing",
    hub: "Chennai Hub",
    severity: "Medium",
    time: "10:20",
  },
  {
    title: "Scan verification pending",
    hub: "Bengaluru Hub",
    severity: "Low",
    time: "10:10",
  },
];