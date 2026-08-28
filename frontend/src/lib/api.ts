import { AnalyticsResponse, EventFilterParams, EventItem, PaginatedEventsResponse } from "@/types/event";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchEvents(params: EventFilterParams = {}): Promise<PaginatedEventsResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.event_type) searchParams.set("event_type", params.event_type);
  if (params.start_date) searchParams.set("start_date", params.start_date);
  if (params.end_date) searchParams.set("end_date", params.end_date);
  if (params.search) searchParams.set("search", params.search);

  const url = `${API_BASE_URL}/api/events?${searchParams.toString()}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch events (HTTP ${response.status})`);
  }

  return response.json();
}

export async function fetchAnalytics(hours: number = 24): Promise<AnalyticsResponse> {
  const url = `${API_BASE_URL}/api/events/analytics?hours=${hours}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch analytics (HTTP ${response.status})`);
  }

  return response.json();
}

export async function ingestEvent(event: {
  id?: string;
  user_id: string;
  event_type: string;
  payload: Record<string, any>;
  timestamp?: string;
}): Promise<EventItem> {
  const url = `${API_BASE_URL}/api/events`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(event),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to create event (HTTP ${response.status})`);
  }

  return response.json();
}

export async function fetchHealth(): Promise<{ status: string; database: string }> {
  const url = `${API_BASE_URL}/api/health`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Health check failed");
  return response.json();
}
