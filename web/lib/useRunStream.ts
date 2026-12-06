"use client";

import { useEffect, useRef, useState } from "react";

import { clientFetch, wsUrl } from "@/lib/client";
import type { SynapseEvent } from "@/lib/types";

export interface RunStreamState {
  events: SynapseEvent[];
  connected: boolean;
  ended: boolean;
  reconnecting: boolean;
}

export function useRunStream(runId: string | undefined): RunStreamState {
  const [events, setEvents] = useState<SynapseEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [ended, setEnded] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  const seen = useRef<Set<number>>(new Set());
  const maxEventId = useRef<number>(0);
  const endedRef = useRef(false);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryAttempt = useRef(0);

  useEffect(() => {
    if (!runId) return;

    let ws: WebSocket | null = null;
    let disposed = false;

    seen.current = new Set();
    maxEventId.current = 0;
    endedRef.current = false;
    retryAttempt.current = 0;

    setEvents([]);
    setConnected(false);
    setEnded(false);
    setReconnecting(false);

    const backfill = async () => {
      try {
        const afterId = maxEventId.current;
        const freshEvents = await clientFetch<SynapseEvent[]>(
          `/api/v1/runs/${runId}/events?after_id=${afterId}`
        );
        if (disposed) return;
        if (freshEvents.length > 0) {
          const fresh = freshEvents.filter((event) => !seen.current.has(event.id));
          for (const event of fresh) {
            seen.current.add(event.id);
            maxEventId.current = Math.max(maxEventId.current, event.id);
            if (event.type === "run.stream_end") {
              endedRef.current = true;
              setEnded(true);
            }
          }
          if (fresh.length > 0) setEvents((prev) => [...prev, ...fresh]);
        }
      } catch {
        /* backend unreachable; reconnection loop will retry */
      }
    };

    const connect = async () => {
      if (disposed || endedRef.current) return;

      await backfill();
      if (disposed || endedRef.current) return;

      try {
        ws = new WebSocket(wsUrl(runId));
      } catch {
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        if (disposed) {
          ws?.close();
          return;
        }
        setConnected(true);
        setReconnecting(false);
        retryAttempt.current = 0;
      };

      ws.onmessage = (msg: MessageEvent) => {
        if (disposed || typeof msg.data !== "string") return;
        try {
          const event = JSON.parse(msg.data) as SynapseEvent;
          if (seen.current.has(event.id)) return;
          seen.current.add(event.id);
          if (event.id > maxEventId.current) maxEventId.current = event.id;

          setEvents((prev) => [...prev, event]);
          if (event.type === "run.stream_end") {
            endedRef.current = true;
            setEnded(true);
            ws?.close();
          }
        } catch {
          /* ignore malformed frames */
        }
      };

      ws.onclose = (event) => {
        if (disposed) return;
        setConnected(false);
        if (endedRef.current || event.code === 1000) {
          endedRef.current = true;
          setEnded(true);
        } else {
          scheduleReconnect();
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    const scheduleReconnect = () => {
      if (disposed || endedRef.current) return;
      setReconnecting(true);
      const delay = Math.min(1000 * Math.pow(1.5, retryAttempt.current), 10000);
      retryAttempt.current += 1;
      retryTimeoutRef.current = setTimeout(() => {
        if (!disposed && !endedRef.current) {
          connect();
        }
      }, delay);
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      if (ws) ws.close();
    };
  }, [runId]);

  return { events, connected, ended, reconnecting };
}
