"use client";

import React, { useState } from "react";
import { EventItem } from "@/types/event";
import { Badge, getEventTypeBadgeVariant } from "./ui/Badge";
import { formatRelativeTime, formatFullDateTime } from "@/lib/utils";
import { 
  MdOutlineExpandMore, 
  MdOutlineExpandLess, 
  MdContentCopy, 
  MdPersonOutline,
  MdAccessTime
} from "react-icons/md";
import { IoCheckmark } from "react-icons/io5";

interface EventCardProps {
  event: EventItem;
  isNew?: boolean;
}

export function EventCard({ event, isNew = false }: EventCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyPayload = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(JSON.stringify(event.payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const payloadKeysCount = Object.keys(event.payload || {}).length;

  return (
    <div
      className={`group rounded-xl border transition-all duration-200 ${
        isNew
          ? "border-cyan-500/60 bg-cyan-950/20 shadow-lg shadow-cyan-950/40 animate-pulse"
          : "border-slate-800/90 bg-slate-900/50 hover:bg-slate-900/80 hover:border-slate-700"
      }`}
    >
      {/* Event Header Summary Row */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Event Type Badge */}
          <Badge variant={getEventTypeBadgeVariant(event.event_type)}>
            {event.event_type}
          </Badge>

          {/* User Tag */}
          <div className="flex items-center gap-1 text-xs text-slate-300 bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-800">
            <MdPersonOutline className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono text-[11px]">{event.user_id}</span>
          </div>

          {/* Quick Payload Snippet */}
          <div className="text-xs text-slate-400 font-mono truncate max-w-xs hidden md:block">
            {JSON.stringify(event.payload).slice(0, 45)}
            {JSON.stringify(event.payload).length > 45 ? "..." : ""}
          </div>
        </div>

        {/* Timestamp & Expand Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-400">
          <span
            title={formatFullDateTime(event.timestamp)}
            className="flex items-center gap-1 text-slate-400 group-hover:text-slate-300 transition-colors"
          >
            <MdAccessTime className="w-3.5 h-3.5 text-slate-500" />
            <span>{formatRelativeTime(event.timestamp)}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
              {payloadKeysCount} {payloadKeysCount === 1 ? "prop" : "props"}
            </span>
            <button className="p-1 rounded text-slate-400 group-hover:text-white">
              {isExpanded ? (
                <MdOutlineExpandLess className="w-4 h-4" />
              ) : (
                <MdOutlineExpandMore className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded JSON Viewer */}
      {isExpanded && (
        <div className="border-t border-slate-800/80 p-4 bg-slate-950/90 rounded-b-xl space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 pb-1 border-b border-slate-900">
            <span className="font-mono text-[11px]">
              Event UUID: <span className="text-slate-300">{event.id}</span>
            </span>
            <button
              onClick={handleCopyPayload}
              className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
            >
              {copied ? (
                <>
                  <IoCheckmark className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <MdContentCopy className="w-3.5 h-3.5" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>

          <pre className="text-xs font-mono text-cyan-300/90 bg-slate-950 p-3 rounded-lg overflow-x-auto border border-slate-800/60 leading-relaxed">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
