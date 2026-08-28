"use client";

import React, { useState } from "react";
import { Header } from "@/components/Header";
import { AnalyticsSection } from "@/components/AnalyticsSection";
import { FiltersBar } from "@/components/FiltersBar";
import { ActivityFeed } from "@/components/ActivityFeed";
import { IngestionModal } from "@/components/IngestionModal";
import { TrafficSimulator } from "@/components/TrafficSimulator";
import { useEvents } from "@/hooks/useEvents";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useEventStream } from "@/hooks/useEventStream";
import { EventFilterParams } from "@/types/event";

export default function DashboardPage() {
  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);
  const [isSimulatorActive, setIsSimulatorActive] = useState(false);

  // Filters & Pagination State
  const [filters, setFilters] = useState<EventFilterParams>({
    page: 1,
    limit: 20,
    event_type: undefined,
    start_date: undefined,
    end_date: undefined,
    search: undefined,
  });

  // Real-Time WebSocket & Polling Stream Hook
  const {
    connectionMode,
    setConnectionMode,
    isConnected,
    isPaused,
    setIsPaused,
    liveEvents,
  } = useEventStream();

  // TanStack Query for Paginated Events (with automatic 5s polling if in polling mode)
  const isPollingActive = connectionMode === "polling";
  const { data: eventsData, isLoading: isEventsLoading } = useEvents(filters, isPollingActive);

  // TanStack Query for 24h Analytics Aggregation
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useAnalytics(24, true);

  const handleFilterChange = (newFilters: Partial<EventFilterParams>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const handleResetFilters = () => {
    setFilters({
      page: 1,
      limit: filters.limit || 20,
      event_type: undefined,
      start_date: undefined,
      end_date: undefined,
      search: undefined,
    });
  };

  const newestLiveEventId = liveEvents.length > 0 ? liveEvents[0].id : undefined;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500/20 selection:text-cyan-200">
      {/* Top Navbar */}
      <Header
        connectionMode={connectionMode}
        setConnectionMode={setConnectionMode}
        isConnected={isConnected}
        isPaused={isPaused}
        setIsPaused={setIsPaused}
        onOpenIngestModal={() => setIsIngestModalOpen(true)}
        isSimulatorActive={isSimulatorActive}
        onToggleSimulator={() => setIsSimulatorActive(!isSimulatorActive)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Mock Traffic Simulator Banner */}
        <TrafficSimulator
          isActive={isSimulatorActive}
          onToggle={() => setIsSimulatorActive(!isSimulatorActive)}
        />

        {/* Analytics Section */}
        <AnalyticsSection
          analytics={analyticsData}
          isLoading={isAnalyticsLoading}
        />

        {/* Activity Feed & Filters Container */}
        <div className="space-y-4">
          <FiltersBar
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
          />

          <ActivityFeed
            events={eventsData?.data || []}
            pagination={eventsData?.pagination}
            isLoading={isEventsLoading}
            onPageChange={(newPage) => handleFilterChange({ page: newPage })}
            onLimitChange={(newLimit) => handleFilterChange({ limit: newLimit, page: 1 })}
            isPaused={isPaused}
            newestEventId={newestLiveEventId}
          />
        </div>
      </main>

      {/* Manual Ingestion Modal */}
      <IngestionModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Real-Time Event Dashboard &bull; Mid-Level Full Stack Assessment</span>
          <span>FastAPI &bull; PostgreSQL &bull; SQLAlchemy &bull; Next.js &bull; Tailwind CSS</span>
        </div>
      </footer>
    </div>
  );
}
