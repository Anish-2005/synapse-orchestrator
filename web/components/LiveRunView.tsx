"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import { planFor, statusesFor } from "@/components/graph-utils";
import { StatusBadge } from "@/components/StatusBadge";
import { CopyButton } from "@/components/CopyButton";
import { clientFetch } from "@/lib/client";
import type { IterationOut, RunDetailOut, SynapseEvent } from "@/lib/types";
import { useRunStream } from "@/lib/useRunStream";
import { IconActivity, IconAlert, IconGitBranch, IconSparkles, IconSquare } from "./icons";

const RunGraph = dynamic(() => import("@/components/RunGraph").then((m) => m.RunGraph), {
  ssr: false,
  loading: () => <div className="graph-placeholder">Loading graph…</div>,
});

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
  const { events, connected, ended, reconnecting } = useRunStream(run.id);
  const [selected, setSelected] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [eventCategory, setEventCategory] = useState<"all" | "agents" | "verdicts">("all");

  const iterations = useMemo(() => {
    const n = Math.max(run.current_iteration, ...events.map((e) => (e.payload.iteration as number) ?? 0));
    return n;
  }, [events, run.current_iteration]);

  useEffect(() => {
    setSelected((s) => (iterations > s ? iterations : s));
  }, [iterations]);

  useEffect(() => {
    if (!confirmCancel) return;
    const t = setTimeout(() => setConfirmCancel(false), 3500);
    return () => clearTimeout(t);
  }, [confirmCancel]);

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

  const filteredEvents = useMemo(() => {
    let list = events.filter((e) => (e.payload.iteration ?? 1) === selected);
    if (eventCategory === "agents") {
      list = list.filter((e) => e.type.startsWith("agent."));
    } else if (eventCategory === "verdicts") {
      list = list.filter((e) => e.type.startsWith("critic.") || e.type.startsWith("iteration."));
    }
    return list;
  }, [events, selected, eventCategory]);

  const cancel = async () => {
    if (!confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    setCancelling(true);
    setCancelError("");
    setConfirmCancel(false);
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
    <>
      <div className="run-grid">
      <section className="card graph-card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconGitBranch width={15} height={15} />
              </span>
              Team graph
            </div>
            <div className="card-desc">iteration {selected || "—"}</div>
          </div>
          <div className="live-hint">
            {isActive && (connected ? <span className="pulse-dot" /> : <span className="pulse-dot dim" />)}
            <span className="muted">
              {ended ? "stream closed" : connected ? "live" : reconnecting ? "reconnecting…" : "connecting…"}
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
                {i.accepted !== null && <span className={`chip-dot ${i.accepted ? "ok" : "reject"}`} />}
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
            {isActive ? "Planning the agent team…" : "No plan recorded for this iteration."}
          </div>
        )}

        {isActive && (
          <div className="card-actions">
            <div>
              {cancelError && <span className="error">{cancelError}</span>}
              {confirmCancel && !cancelError && (
                <span className="muted" style={{ fontSize: 12 }}>
                  Cancel the run? Agents may lose partial work.
                </span>
              )}
            </div>
            <button
              className={`btn ${confirmCancel ? "danger" : "ghost"}`}
              onClick={cancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <>
                  <span className="spinner" /> Cancelling…
                </>
              ) : (
                <>
                  <IconSquare width={14} height={14} />
                  {confirmCancel ? "Confirm cancel" : "Cancel run"}
                </>
              )}
            </button>
          </div>
        )}
      </section>

      <section className="card event-card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconActivity width={15} height={15} />
              </span>
              Verdicts
            </div>
            <div className="card-desc">critic feedback per iteration</div>
          </div>
        </div>
        {liveIterations.length === 0 ? (
          <p className="empty">Waiting for the first iteration…</p>
        ) : (
          <div className="verdict-list">
            {liveIterations.map((i) => (
              <div key={i.iteration_number} className="verdict">
                <div className="verdict-head">
                  <span className="mono" style={{ color: "var(--text)" }}>
                    iter {i.iteration_number}
                  </span>
                  {i.verdict ? (
                    <>
                      <span
                        className={`score-ring${i.verdict.passed ? "" : " fail"}`}
                        style={{ "--p": String(Math.max(0, Math.min(100, Math.round((i.verdict.score ?? 0) * 10)))) } as React.CSSProperties}
                      >
                        <span>{Math.round((i.verdict.score ?? 0) * 10)}</span>
                      </span>
                      <StatusBadge status={i.verdict.passed ? "completed" : "failed"} />
                    </>
                  ) : (
                    <span className="badge muted">PENDING</span>
                  )}
                </div>
                {i.verdict?.feedback && <p className="verdict-feedback">{i.verdict.feedback}</p>}
                {i.report && (
                  <details className="report">
                    <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span>Report (Iteration {i.iteration_number})</span>
                      <CopyButton text={i.report} label="Copy report" />
                    </summary>
                    <pre>{i.report}</pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}

      </section>

      <section className="card event-card wide">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconAlert width={15} height={15} />
              </span>
              Event stream
            </div>
            <div className="card-desc">iteration {selected || "—"}</div>
          </div>

          <div className="segment" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={eventCategory === "all" ? "active" : ""}
              onClick={() => setEventCategory("all")}
              style={{ padding: "2px 8px", fontSize: "11px" }}
            >
              All
            </button>
            <button
              type="button"
              className={eventCategory === "agents" ? "active" : ""}
              onClick={() => setEventCategory("agents")}
              style={{ padding: "2px 8px", fontSize: "11px" }}
            >
              Agents
            </button>
            <button
              type="button"
              className={eventCategory === "verdicts" ? "active" : ""}
              onClick={() => setEventCategory("verdicts")}
              style={{ padding: "2px 8px", fontSize: "11px" }}
            >
              Verdicts
            </button>
          </div>
        </div>
        {filteredEvents.length === 0 ? (
          <p className="empty">No events yet.</p>
        ) : (
          <ol className="timeline">
            {filteredEvents.map((e) => (
              <li key={e.id} className={`tl-item type-${e.type.replace(/\./g, "-")}`}>
                <span className="tl-rail">
                  <span className="tl-dot" />
                  <span className="tl-line" />
                </span>
                <span className="event-label">{eventLabel(e)}</span>
                {eventSummary(e) && <span className="event-summary">{eventSummary(e)}</span>}
                <span className="event-ts">{new Date(e.ts * 1000).toLocaleTimeString()}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>

    {run.final_report && (
      <section className="card" style={{ marginTop: "1.25rem" }}>
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconSparkles width={15} height={15} />
              </span>
              Synthesized Output Artifact
            </div>
            <div className="card-desc">
              Consensus intelligence synthesized across all executed agent iterations
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span
              className="mono muted"
              style={{ fontSize: "11px", background: "var(--surface-2)", border: "1px solid var(--border)", padding: "2px 6px", borderRadius: "var(--r-xs)" }}
            >
              {run.final_report.split(/\s+/).length} words · {run.final_report.length} chars
            </span>
            <CopyButton text={run.final_report} label="Copy artifact" />
          </div>
        </div>
        <div
          style={{
            background: "var(--surface-2)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-sm)",
            padding: "18px 22px",
            fontFamily: "var(--sans)",
            fontSize: "13.5px",
            lineHeight: 1.65,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            maxHeight: "560px",
            overflowY: "auto",
            color: "var(--text)",
          }}
        >
          {run.final_report}
        </div>
      </section>
    )}
    </>
  );
}
