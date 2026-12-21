export interface Hub {
  id: number;
  hub_code: string;
  name: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  status: string;
  created_at: string;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "";

export async function getHubs(): Promise<Hub[]> {
  const response = await fetch(`${API_BASE_URL}/api/hubs`);

  if (!response.ok) {
    throw new Error(`Failed to fetch hubs: ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid hubs response from server.");
  }

  return data as Hub[];
}