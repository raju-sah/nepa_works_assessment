"use client";

import React, { useEffect, useRef, useState } from "react";
import { ingestEvent } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { MdAutoGraph, MdStop, MdPlayArrow, MdCheckCircle } from "react-icons/md";
import { Badge } from "./ui/Badge";

interface TrafficSimulatorProps {
  isActive: boolean;
  onToggle: () => void;
}

const MOCK_USERS = [
  "usr_eva_9102",
  "usr_marcus_4810",
  "usr_liam_7721",
  "usr_sophia_3901",
  "usr_kai_6019",
  "usr_chloe_8231",
  "usr_daniel_1109",
];

const MOCK_EVENT_TEMPLATES = [
  {
    event_type: "page_view",
    payloads: [
      { path: "/checkout", referrer: "google.com", device: "Desktop Chrome" },
      { path: "/pricing", referrer: "/home", device: "iPhone Safari" },
      { path: "/docs/rest-api", referrer: "/docs", device: "MacOS Chrome" },
      { path: "/dashboard/analytics", referrer: "/login", device: "Linux Firefox" },
    ],
  },
  {
    event_type: "purchase",
    payloads: [
      { plan: "Pro Annual", amount: 290.0, currency: "USD", payment: "stripe" },
      { plan: "Enterprise Monthly", amount: 999.0, currency: "USD", payment: "wire" },
      { plan: "Starter Monthly", amount: 29.0, currency: "USD", payment: "paypal" },
    ],
  },
  {
    event_type: "user_login",
    payloads: [
      { method: "oauth_github", ip_geo: "US-West", browser: "Chrome" },
      { method: "oauth_google", ip_geo: "EU-Central", browser: "Safari" },
      { method: "email_otp", ip_geo: "AP-South", browser: "Edge" },
    ],
  },
  {
    event_type: "item_click",
    payloads: [
      { button: "btn_upgrade_pro", page: "/pricing", campaign: "q3_promo" },
      { button: "btn_download_logs", page: "/events", format: "json" },
      { button: "btn_invite_team", page: "/settings", role: "admin" },
    ],
  },
  {
    event_type: "settings_update",
    payloads: [
      { key: "rate_limit_alert", enabled: true, threshold: 25 },
      { key: "dark_mode", enabled: true, theme: "midnight" },
    ],
  },
];

export function TrafficSimulator({ isActive, onToggle }: TrafficSimulatorProps) {
  const queryClient = useQueryClient();
  const [generatedCount, setGeneratedCount] = useState(0);
  const [lastEmitted, setLastEmitted] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(async () => {
        try {
          const user = MOCK_USERS[Math.floor(Math.random() * MOCK_USERS.length)];
          const template = MOCK_EVENT_TEMPLATES[Math.floor(Math.random() * MOCK_EVENT_TEMPLATES.length)];
          const payload = template.payloads[Math.floor(Math.random() * template.payloads.length)];

          await ingestEvent({
            user_id: user,
            event_type: template.event_type,
            payload: payload,
          });

          setGeneratedCount((c) => c + 1);
          setLastEmitted(`${template.event_type} (${user})`);
          queryClient.invalidateQueries({ queryKey: ["events"] });
          queryClient.invalidateQueries({ queryKey: ["analytics"] });
        } catch (error) {
          console.error("Traffic simulator ingestion error:", error);
        }
      }, 2500);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, queryClient]);

  if (!isActive) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-950/80 via-blue-950/80 to-slate-900/90 border border-indigo-500/40 rounded-xl p-3.5 mb-4 shadow-lg shadow-indigo-950/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 flex items-center justify-center animate-spin">
          <MdAutoGraph className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">Live Mock Traffic Generator</span>
            <Badge variant="success">Active (2.5s intervals)</Badge>
          </div>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Auto-ingesting synthetic user activity logs into PostgreSQL & broadcasting over WebSocket.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Simulated Events</span>
          <span className="font-mono font-bold text-cyan-300 text-sm">{generatedCount} sent</span>
        </div>

        <button
          onClick={onToggle}
          className="flex items-center gap-1 bg-rose-600/80 hover:bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shadow-md shadow-rose-900/40"
        >
          <MdStop className="w-4 h-4" />
          <span>Stop Simulator</span>
        </button>
      </div>
    </div>
  );
}
