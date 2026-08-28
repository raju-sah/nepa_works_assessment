"use client";

import React from "react";
import { ConnectionMode } from "@/types/event";
import { Button } from "./ui/Button";
import { Badge } from "./ui/Badge";
import { 
  MdSensors, 
  MdRefresh, 
  MdPause, 
  MdPlayArrow, 
  MdAdd, 
  MdAutoGraph 
} from "react-icons/md";
import { IoPulseOutline, IoCheckmarkCircle, IoCloseCircle } from "react-icons/io5";

interface HeaderProps {
  connectionMode: ConnectionMode;
  setConnectionMode: (mode: ConnectionMode) => void;
  isConnected: boolean;
  isPaused: boolean;
  setIsPaused: (paused: boolean) => void;
  onOpenIngestModal: () => void;
  isSimulatorActive: boolean;
  onToggleSimulator: () => void;
}

export function Header({
  connectionMode,
  setConnectionMode,
  isConnected,
  isPaused,
  setIsPaused,
  onOpenIngestModal,
  isSimulatorActive,
  onToggleSimulator,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-blue-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <IoPulseOutline className="w-6 h-6 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Event<span className="text-cyan-400">Stream</span>
              </h1>
              <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider bg-cyan-950 text-cyan-400 border border-cyan-800/60 px-2 py-0.5 rounded-full">
                Live Ingestion Engine
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Real-time PostgreSQL activity logs & analytics
            </p>
          </div>
        </div>

        {/* Center: Connection State & Mode Controls */}
        <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 p-1 rounded-xl">
          {/* Mode Selector */}
          <button
            onClick={() => setConnectionMode("websocket")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              connectionMode === "websocket"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MdSensors className="w-4 h-4" />
            <span className="hidden md:inline">WebSocket</span>
            {connectionMode === "websocket" && (
              <span className="flex h-2 w-2 relative ml-0.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isConnected ? "bg-emerald-400" : "bg-amber-400"} opacity-75`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
              </span>
            )}
          </button>

          <button
            onClick={() => setConnectionMode("polling")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              connectionMode === "polling"
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MdRefresh className="w-4 h-4" />
            <span className="hidden md:inline">5s Polling</span>
          </button>

          {/* Pause Feed Button */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? "Resume live stream" : "Pause live stream to inspect"}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isPaused
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {isPaused ? <MdPlayArrow className="w-4 h-4" /> : <MdPause className="w-4 h-4" />}
            <span className="hidden lg:inline">{isPaused ? "Paused" : "Live"}</span>
          </button>
        </div>

        {/* Right Actions: Ingest Event & Simulator */}
        <div className="flex items-center gap-2">
          {/* Simulator Toggle */}
          <Button
            variant={isSimulatorActive ? "glow" : "outline"}
            size="sm"
            onClick={onToggleSimulator}
            className={isSimulatorActive ? "animate-pulse" : ""}
          >
            <MdAutoGraph className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isSimulatorActive ? "Simulating..." : "Auto Simulator"}
            </span>
          </Button>

          {/* New Event Modal Trigger */}
          <Button variant="default" size="sm" onClick={onOpenIngestModal}>
            <MdAdd className="w-4 h-4" />
            <span>Ingest Event</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
