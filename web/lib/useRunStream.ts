"use client";

import { useEffect, useRef, useState } from "react";

import { clientFetch, wsUrl } from "@/lib/client";
import type { SynapseEvent } from "@/lib/types";

export interface RunStreamState {
  events: SynapseEvent[];
  connected: boolean;
  ended: boolean;
}

export function useRunStream(runId: string | undefined): RunStreamState {
  const [events, setEvents] = useState<SynapseEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [ended, setEnded] = useState(false);
  const seen = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!runId) return;
    let ws: WebSocket | null = null;
    let disposed = false;
    seen.current = new Set();
    setEvents([]);
    setConnected(false);
    setEnded(false);

    (async () => {
      try {
        const backfill = await clientFetch<SynapseEvent[]>(`/api/v1/runs/${runId}/events?after_id=0`);
        if (disposed) return;
        setEvents((prev) => {
          const fresh = backfill.filter((e) => !seen.current.has(e.id));
          for (const e of fresh) seen.current.add(e.id);
          return [...prev, ...fresh];
        });
      } catch {
        /* backend unreachable — the socket will surface the error state */
      }
      if (disposed) return;

      ws = new WebSocket(wsUrl(runId));
      ws.onopen = () => setConnected(true);
      ws.onmessage = async (msg: MessageEvent) => {
        try {
          const text = typeof msg.data === "string" ? msg.data : await msg.data.text();
          const event = JSON.parse(text) as SynapseEvent;
          if (seen.current.has(event.id)) return;
          seen.current.add(event.id);
          setEvents((prev) => [...prev, event]);
          if (event.type === "run.stream_end") setEnded(true);
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onclose = () => {
        setConnected(false);
        setEnded(true);
      };
      ws.onerror = () => ws?.close();
    })();

    return () => {
      disposed = true;
      ws?.close();
    };
  }, [runId]);

  return { events, connected, ended };
}
