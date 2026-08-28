import { useQuery } from "@tanstack/react-query";
import { fetchAnalytics } from "@/lib/api";
import { AnalyticsResponse } from "@/types/event";

export function useAnalytics(hours: number = 24, autoRefresh: boolean = true) {
  return useQuery<AnalyticsResponse>({
    queryKey: ["analytics", hours],
    queryFn: () => fetchAnalytics(hours),
    refetchInterval: autoRefresh ? 10000 : false,
    staleTime: 5000,
  });
}
