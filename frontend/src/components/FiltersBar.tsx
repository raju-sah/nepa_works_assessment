"use client";

import React, { useState, useEffect } from "react";
import { EventFilterParams } from "@/types/event";
import { Input } from "./ui/Input";
import { Button } from "./ui/Button";
import { 
  MdFilterList, 
  MdSearch, 
  MdClear, 
  MdAccessTime,
  MdLayers
} from "react-icons/md";

interface FiltersBarProps {
  filters: EventFilterParams;
  onFilterChange: (newFilters: Partial<EventFilterParams>) => void;
  onResetFilters: () => void;
}

const EVENT_TYPE_PILLS = [
  { label: "All Events", value: "" },
  { label: "Page Views", value: "page_view" },
  { label: "Logins", value: "user_login" },
  { label: "Purchases", value: "purchase" },
  { label: "Clicks", value: "item_click" },
  { label: "Settings", value: "settings_update" },
];

const TIME_PRESETS = [
  { label: "All Time", value: "" },
  { label: "Last 15m", value: "15m" },
  { label: "Last 1h", value: "1h" },
  { label: "Last 24h", value: "24h" },
  { label: "Last 7d", value: "7d" },
];

export function FiltersBar({ filters, onFilterChange, onResetFilters }: FiltersBarProps) {
  const [searchTerm, setSearchTerm] = useState(filters.search || "");
  const [selectedTimePreset, setSelectedTimePreset] = useState("");

  // Debounced search input handler
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchTerm !== (filters.search || "")) {
        onFilterChange({ search: searchTerm.trim() ? searchTerm.trim() : undefined, page: 1 });
      }
    }, 350);
    return () => clearTimeout(handler);
  }, [searchTerm, filters.search, onFilterChange]);

  const handleTimePresetChange = (preset: string) => {
    setSelectedTimePreset(preset);
    const now = new Date();
    let startDate: string | undefined = undefined;

    if (preset === "15m") {
      startDate = new Date(now.getTime() - 15 * 60 * 1000).toISOString();
    } else if (preset === "1h") {
      startDate = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    } else if (preset === "24h") {
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    } else if (preset === "7d") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    }

    onFilterChange({ start_date: startDate, page: 1 });
  };

  const hasActiveFilters = Boolean(
    filters.event_type || filters.search || filters.start_date || filters.end_date
  );

  const handleReset = () => {
    setSearchTerm("");
    setSelectedTimePreset("");
    onResetFilters();
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mb-4 space-y-3.5 backdrop-blur-md">
      {/* Top Row: Search & Time Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full sm:max-w-md">
          <MdSearch className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search payload JSON or user_id..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-8 bg-slate-950/80 border-slate-700/80 text-xs sm:text-sm"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
            >
              <MdClear className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Date Presets & Reset Button */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800">
            <MdAccessTime className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5 hidden sm:block" />
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handleTimePresetChange(preset.value)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                  selectedTimePreset === preset.value
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 shrink-0"
            >
              <MdClear className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>

      {/* Bottom Row: Event Type Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 flex items-center gap-1 mr-1 font-medium shrink-0">
          <MdLayers className="w-3.5 h-3.5" />
          <span>Type:</span>
        </span>
        {EVENT_TYPE_PILLS.map((pill) => {
          const isActive = (filters.event_type || "") === pill.value;
          return (
            <button
              key={pill.value}
              onClick={() => onFilterChange({ event_type: pill.value ? pill.value : undefined, page: 1 })}
              className={`px-3 py-1 rounded-full border text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/60 shadow-sm"
                  : "bg-slate-950/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
