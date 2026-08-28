"use client";

import React from "react";
import { EventItem, PaginationMetadata } from "@/types/event";
import { EventCard } from "./EventCard";
import { Button } from "./ui/Button";
import { 
  MdFormatListBulleted, 
  MdChevronLeft, 
  MdChevronRight, 
  MdInbox,
  MdPauseCircle
} from "react-icons/md";

interface ActivityFeedProps {
  events: EventItem[];
  pagination?: PaginationMetadata;
  isLoading: boolean;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  isPaused: boolean;
  newestEventId?: string;
}

export function ActivityFeed({
  events,
  pagination,
  isLoading,
  onPageChange,
  onLimitChange,
  isPaused,
  newestEventId,
}: ActivityFeedProps) {
  const currentPage = pagination?.page || 1;
  const totalPages = pagination?.total_pages || 1;
  const totalItems = pagination?.total || 0;
  const limit = pagination?.limit || 20;

  return (
    <div className="space-y-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <MdFormatListBulleted className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm sm:text-base font-semibold text-white">Live Activity Stream</h2>
          <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
            {totalItems.toLocaleString()} events
          </span>
          {isPaused && (
            <span className="flex items-center gap-1 text-xs bg-amber-950/80 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full">
              <MdPauseCircle className="w-3.5 h-3.5" />
              <span>Feed Paused</span>
            </span>
          )}
        </div>

        {/* Page size limit selector */}
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Show:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Events List / Empty / Skeleton State */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-900/60 border border-slate-800/80 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center flex flex-col items-center justify-center space-y-3">
          <div className="p-3 rounded-full bg-slate-800/60 text-slate-400">
            <MdInbox className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-slate-200">No matching events found</h3>
            <p className="text-xs text-slate-400 max-w-sm">
              Try adjusting your search filters or start the Traffic Simulator to ingest live mock events.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isNew={event.id === newestEventId}
            />
          ))}
        </div>
      )}

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 px-1 text-xs text-slate-400">
          <div>
            Page <span className="text-white font-medium">{currentPage}</span> of{" "}
            <span className="text-white font-medium">{totalPages}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={!pagination?.has_prev}
              className="text-xs"
            >
              <MdChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={!pagination?.has_next}
              className="text-xs"
            >
              <span>Next</span>
              <MdChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
