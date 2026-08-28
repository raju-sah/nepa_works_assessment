"use client";

import React from "react";
import { AnalyticsResponse } from "@/types/event";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/Card";
import { 
  MdAnalytics, 
  MdPeople, 
  MdOutlineSpeed, 
  MdTrendingUp,
  MdPieChart
} from "react-icons/md";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  AreaChart,
  Area,
  Cell,
} from "recharts";

interface AnalyticsSectionProps {
  analytics?: AnalyticsResponse;
  isLoading: boolean;
}

const BAR_COLORS = ["#38bdf8", "#818cf8", "#c084fc", "#34d399", "#fbbf24", "#f87171"];

export function AnalyticsSection({ analytics, isLoading }: AnalyticsSectionProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  const totalEvents = analytics?.total_events_24h || 0;
  const uniqueUsers = analytics?.unique_users_24h || 0;
  const topEventType = analytics?.event_counts_per_type?.[0]?.event_type || "N/A";
  const topEventPct = analytics?.event_counts_per_type?.[0]?.percentage || 0;
  const avgHourlyThroughput = (totalEvents / 24).toFixed(1);

  // Prepare chart data
  const barData = analytics?.event_counts_per_type?.slice(0, 6).map((item) => ({
    name: item.event_type,
    count: item.count,
    percentage: item.percentage,
  })) || [];

  const trendData = analytics?.hourly_trends?.map((item) => {
    let label = item.hour;
    try {
      const d = new Date(item.hour);
      label = `${d.getHours().toString().padStart(2, "0")}:00`;
    } catch {
      label = item.hour;
    }
    return {
      hour: label,
      count: item.count,
    };
  }) || [];

  return (
    <div className="space-y-4 mb-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Events */}
        <Card className="bg-gradient-to-br from-slate-900/90 to-blue-950/20 border-blue-900/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Ingested (24h)
            </span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <MdAnalytics className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white tracking-tight">
              {totalEvents.toLocaleString()}
            </div>
            <p className="text-xs text-blue-400/80 mt-1 flex items-center gap-1">
              <MdTrendingUp className="w-3.5 h-3.5" />
              <span>Real-time DB aggregate</span>
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Unique Users */}
        <Card className="bg-gradient-to-br from-slate-900/90 to-indigo-950/20 border-indigo-900/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Users (24h)
            </span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <MdPeople className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white tracking-tight">
              {uniqueUsers.toLocaleString()}
            </div>
            <p className="text-xs text-indigo-400/80 mt-1">
              Distinct user_id actors
            </p>
          </CardContent>
        </Card>

        {/* Card 3: Top Event Type */}
        <Card className="bg-gradient-to-br from-slate-900/90 to-cyan-950/20 border-cyan-900/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Top Event Type
            </span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
              <MdPieChart className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-300 tracking-tight capitalize truncate">
              {topEventType.replace(/_/g, " ")}
            </div>
            <p className="text-xs text-cyan-400/80 mt-1">
              {topEventPct}% of total volume
            </p>
          </CardContent>
        </Card>

        {/* Card 4: Ingestion Velocity */}
        <Card className="bg-gradient-to-br from-slate-900/90 to-emerald-950/20 border-emerald-900/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Avg Throughput
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <MdOutlineSpeed className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white tracking-tight">
              {avgHourlyThroughput} <span className="text-xs text-slate-400 font-normal">/ hr</span>
            </div>
            <p className="text-xs text-emerald-400/80 mt-1">
              Based on 24h rolling window
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Event Type Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>
              <MdPieChart className="w-4 h-4 text-cyan-400" />
              Event Volume by Type (Last 24 Hours)
            </CardTitle>
            <p className="text-xs text-slate-400">
              Distribution of activity event categories
            </p>
          </CardHeader>
          <CardContent className="h-56 pt-2">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 0 }}>
                  <XAxis type="number" stroke="#64748b" fontSize={11} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#94a3b8"
                    fontSize={11}
                    width={90}
                    tickFormatter={(v) => v.replace(/_/g, " ")}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                    formatter={(value: any) => [`${value} events`, "Count"]}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {barData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No events recorded in the last 24 hours
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chart 2: 24-Hour Time Series Trends */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>
              <MdTrendingUp className="w-4 h-4 text-indigo-400" />
              24-Hour Activity Timeline
            </CardTitle>
            <p className="text-xs text-slate-400">
              Hourly event density distribution
            </p>
          </CardHeader>
          <CardContent className="h-56 pt-2">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#818cf8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#818cf8" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} width={30} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#818cf8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCount)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No timeline data available for the last 24 hours
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
