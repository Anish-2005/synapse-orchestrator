"use client";

import { useEffect, useMemo, useState } from "react";

import { planFor, RunGraph, statusesFor } from "@/components/RunGraph";
import { StatusBadge } from "@/components/StatusBadge";
import { clientFetch } from "@/lib/client";
import type { IterationOut, RunDetailOut, SynapseEvent } from "@/lib/types";
import { useRunStream } from "@/lib/useRunStream";

const ACTIVE = ["queued", "running"];

const EVENT_META: Record<string, string> = {
  "run.started": "run started",
  "run.completed": "run completed",
  "run.failed": "run failed",
  "run.cancelled": "run cancelled",
  "iteration.started": "iteration started",
  "plan.generated": "team designed",
  "agent.started": "agent started",
  "agent.finished": "agent finished",
  "agent.failed": "agent failed",
  "synthesis.started": "synthesis started",
  "synthesis.completed": "synthesis completed",
  "critic.verdict": "critic verdict",
  "iteration.completed": "iteration completed",
  "run.rearchitecting": "re-architecting team",
};

function eventLabel(e: SynapseEvent): string {
  return EVENT_META[e.type] ?? e.type;
}

function eventSummary(e: SynapseEvent): string {
  const p = e.payload;
  switch (e.type) {
    case "agent.started":
    case "agent.finished":
      return `${(p.role as string) ?? (p.agent_id as string) ?? ""}`;
    case "agent.failed":
      return `${(p.agent_id as string) ?? ""} — ${String(p.error ?? "").slice(0, 80)}`;
    case "critic.verdict":
      return `score ${String(p.score ?? "?")} — ${String(p.feedback ?? "").slice(0, 90)}`;
    case "plan.generated": {
      const agents = (p.plan as { agents?: { role?: string }[] } | undefined)?.agents;
      return agents ? agents.map((a) => a.role).join(" · ") : "";
    }
    case "iteration.completed":
      return p.accepted ? "accepted by critic" : "rejected";
    default:
      return "";
  }
}

export function LiveRunView({ run }: { run: RunDetailOut }) {
  const { events, connected, ended } = useRunStream(run.id);
  const [selected, setSelected] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const iterations = useMemo(() => {
    const n = Math.max(run.current_iteration, ...events.map((e) => (e.payload.iteration as number) ?? 0));
    return n;
  }, [events, run.current_iteration]);

  useEffect(() => {
    setSelected((s) => (iterations > s ? iterations : s));
  }, [iterations]);

  const liveIterations: IterationOut[] = useMemo(() => {
    const out = run.iterations.map((i) => ({ ...i }));
    for (let n = 1; n <= iterations; n++) {
      const plan = planFor(events, n);
      const verdict = events
        .filter((e) => e.type === "critic.verdict" && (e.payload.iteration ?? 1) === n)
        .map((e) => ({
          passed: e.payload.passed as boolean,
          score: e.payload.score as number,
          feedback: (e.payload.feedback as string) ?? "",
        }))
        .at(-1);
      const existing = out.find((i) => i.iteration_number === n);
      if (!existing) {
        out.push({
          iteration_number: n,
          plan,
          report: null,
          verdict: verdict ?? null,
          trace: null,
          accepted: verdict?.passed ?? null,
          created_at: "",
        });
      } else {
        if (existing.plan === null && plan) existing.plan = plan;
        if (!existing.verdict && verdict) existing.verdict = verdict;
      }
    }
    return out.sort((a, b) => a.iteration_number - b.iteration_number);
  }, [events, iterations, run.iterations]);

  const selectedIteration = liveIterations.find((i) => i.iteration_number === selected);
  const plan = selectedIteration?.plan ?? null;
  const statuses = statusesFor(events, selected);

  const filteredEvents = useMemo(
    () => events.filter((e) => (e.payload.iteration ?? 1) === selected),
    [events, selected]
  );

  const cancel = async () => {
    setCancelling(true);
    setCancelError("");
    try {
      await clientFetch(`/api/v1/runs/${run.id}`, { method: "DELETE" });
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setCancelling(false);
    }
  };

  const isActive = ACTIVE.includes(run.status);

  return (
    <div className="run-grid">
      <section className="card graph-card">
        <div className="card-head">
          <h2>
            Team graph{" "}
            <span className="muted">— iteration {selected || "—"}</span>
          </h2>
          <div className="live-hint">
            {isActive && (connected ? <span className="pulse-dot" /> : <span className="pulse-dot dim" />)}
            <span className="muted">
              {ended ? "stream closed" : connected ? "live" : "connecting…"}
            </span>
          </div>
        </div>

        {liveIterations.length > 1 && (
          <div className="chip-row">
            {liveIterations.map((i) => (
              <button
                key={i.iteration_number}
                className={`chip${selected === i.iteration_number ? " active" : ""}`}
                onClick={() => setSelected(i.iteration_number)}
              >
                Iteration {i.iteration_number}
                {i.accepted !== null && (
                  <span className={`chip-dot ${i.accepted ? "ok" : "reject"}`} />
                )}
              </button>
            ))}
          </div>
        )}

        {plan ? (
          <div className="graph-stage">
            <RunGraph plan={plan} statuses={statuses} />
            {plan.reasoning && <p className="plan-reasoning mono">⤷ {plan.reasoning}</p>}
          </div>
        ) : (
          <div className="graph-placeholder">
            {isActive
              ? "Planning the agent team…"
              : "No plan recorded for this iteration."}
          </div>
        )}

        {isActive && (
          <div className="card-actions">
            {cancelError && <span className="error">{cancelError}</span>}
            <button className="btn danger" onClick={cancel} disabled={cancelling}>
              {cancelling ? "Cancelling…" : "Cancel run"}
            </button>
          </div>
        )}
      </section>

      <section className="card event-card">
        <div className="card-head">
          <h2>Verdicts</h2>
        </div>
        {liveIterations.length === 0 ? (
          <p className="empty">Waiting for the first iteration…</p>
        ) : (
          <div className="verdict-list">
            {liveIterations.map((i) => (
              <div key={i.iteration_number} className="verdict">
                <div className="verdict-head">
                  <span className="mono">iter {i.iteration_number}</span>
                  {i.verdict ? (
                    <StatusBadge status={i.verdict.passed ? "completed" : "failed"} />
                  ) : (
                    <span className="badge muted">PENDING</span>
                  )}
                  {i.verdict && <span className="mono muted">score {i.verdict.score}</span>}
                </div>
                {i.verdict?.feedback && <p className="verdict-feedback">{i.verdict.feedback}</p>}
                {i.report && (
                  <details className="report">
                    <summary>Report</summary>
                    <pre>{i.report}</pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}

        {run.final_report && (
          <div className="final-report">
            <h3>Final report</h3>
            <pre>{run.final_report}</pre>
          </div>
        )}
      </section>

      <section className="card event-card wide">
        <div className="card-head">
          <h2>
            Event stream{" "}
            <span className="muted">— iteration {selected || "—"}</span>
          </h2>
        </div>
        {filteredEvents.length === 0 ? (
          <p className="empty">No events yet.</p>
        ) : (
          <ol className="event-log">
            {filteredEvents.map((e) => (
              <li key={e.id} className={`event-row type-${e.type.replace(/\./g, "-")}`}>
                <span className="event-id mono muted">#{e.id}</span>
                <span className="event-label mono">{eventLabel(e)}</span>
                {eventSummary(e) && <span className="event-summary">{eventSummary(e)}</span>}
                <span className="event-ts mono muted">{new Date(e.ts * 1000).toLocaleTimeString()}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
