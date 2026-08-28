"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ConnectionMode, EventItem } from "@/types/event";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/events";

export function useEventStream() {
  const queryClient = useQueryClient();
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("websocket");
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [lastHeartbeat, setLastHeartbeat] = useState<Date | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const connectWebSocket = useCallback(() => {
    if (connectionMode !== "websocket") return;

    try {
      const ws = new WebSocket(WS_URL);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Start ping heartbeat every 25s
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "PING" }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "PONG") {
            setLastHeartbeat(new Date());
          } else if (msg.type === "NEW_EVENT") {
            const newEvent: EventItem = msg.data;
            if (!isPaused) {
              setLiveEvents((prev) => [newEvent, ...prev.slice(0, 49)]);
              // Invalidate TanStack query cache so feed and analytics update immediately
              queryClient.invalidateQueries({ queryKey: ["events"] });
              queryClient.invalidateQueries({ queryKey: ["analytics"] });
            }
          }
        } catch (e) {
          console.error("Error parsing WebSocket message:", e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        // Attempt auto-reconnection after 3 seconds if still in websocket mode
        if (connectionMode === "websocket") {
          reconnectTimeoutRef.current = setTimeout(() => {
            connectWebSocket();
          }, 3000);
        }
      };

      ws.onerror = (error) => {
        console.warn("WebSocket connection error:", error);
        ws.close();
      };
    } catch (err) {
      console.error("Failed to initialize WebSocket:", err);
    }
  }, [connectionMode, isPaused, queryClient]);

  useEffect(() => {
    if (connectionMode === "websocket") {
      connectWebSocket();
    } else {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setIsConnected(false);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, [connectionMode, connectWebSocket]);

  return {
    connectionMode,
    setConnectionMode,
    isConnected,
    isPaused,
    setIsPaused,
    liveEvents,
    lastHeartbeat,
  };
}
