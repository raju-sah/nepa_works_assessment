import { useQuery } from "@tanstack/react-query";
import { fetchEvents } from "@/lib/api";
import { EventFilterParams, PaginatedEventsResponse } from "@/types/event";

export function useEvents(filters: EventFilterParams, isPolling: boolean = false) {
  return useQuery<PaginatedEventsResponse>({
    queryKey: ["events", filters],
    queryFn: () => fetchEvents(filters),
    refetchInterval: isPolling ? 5000 : false,
    staleTime: 1000,
  });
}
