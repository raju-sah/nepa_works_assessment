export interface EventItem {
  id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, any>;
  timestamp: string; // ISO 8601 UTC string
}

export interface PaginationMetadata {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginatedEventsResponse {
  data: EventItem[];
  pagination: PaginationMetadata;
}

export interface EventTypeCount {
  event_type: string;
  count: number;
  percentage: number;
}

export interface HourlyTrend {
  hour: string;
  count: number;
}

export interface TimeRange {
  start: string;
  end: string;
}

export interface AnalyticsResponse {
  time_range: TimeRange;
  total_events_24h: number;
  unique_users_24h: number;
  event_counts_per_type: EventTypeCount[];
  hourly_trends: HourlyTrend[];
}

export interface EventFilterParams {
  page?: number;
  limit?: number;
  event_type?: string;
  start_date?: string;
  end_date?: string;
  search?: string;
}

export type ConnectionMode = "websocket" | "polling" | "paused";
