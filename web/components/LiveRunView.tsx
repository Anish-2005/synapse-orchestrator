"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { planFor, statusesFor } from "@/components/graph-utils";
import { PassedBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { ReportContent } from "@/components/ReportContent";
import { CopyButton } from "@/components/CopyButton";
import { clientFetch } from "@/lib/client";
import type { IterationOut, RunDetailOut, SynapseEvent } from "@/lib/types";
import { useRunStream } from "@/lib/useRunStream";
import { IconActivity, IconClock, IconGitBranch, IconLayers, IconSquare } from "./icons";

const RunGraph = dynamic(() => import("@/components/RunGraph").then((m) => m.RunGraph), {
  ssr: false,
  loading: () => <div className="graph-placeholder" role="status">
    <EmptyState icon={<span className="spinner" />} title="Loading workflow" />
  </div>,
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
  const label = EVENT_META[e.type] ?? e.type;
  return label.charAt(0).toUpperCase() + label.slice(1);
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
  const router = useRouter();
  const { events, connected, ended, reconnecting } = useRunStream(run.id);
  const isActive = ACTIVE.includes(run.status);
  const [selected, setSelected] = useState(run.current_iteration);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [eventCategory, setEventCategory] = useState<"all" | "agents" | "verdicts">("all");

  useEffect(() => {
    if (ended && isActive) router.refresh();
  }, [ended, isActive, router]);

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

  const iterationEvents = useMemo(() => events.filter((e) => (e.payload.iteration ?? 1) === selected), [events, selected]);
  const filteredEvents = useMemo(() => {
    if (eventCategory === "agents") return iterationEvents.filter((e) => e.type.startsWith("agent."));
    if (eventCategory === "verdicts") return iterationEvents.filter((e) => e.type.startsWith("critic.") || e.type.startsWith("iteration."));
    return iterationEvents;
  }, [iterationEvents, eventCategory]);
  const eventsFilteredOut = iterationEvents.length > 0 && filteredEvents.length === 0;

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
      router.refresh();
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="run-grid">
      <div className="run-primary">
        <section className="card graph-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                Workflow
              </h2>
            </div>
            <div className="graph-context">
              {plan && <span className="graph-agent-count">{plan.agents.length} {plan.agents.length === 1 ? "agent" : "agents"}</span>}
              <div className="live-hint">
                {isActive && <span className={connected ? "pulse-dot" : "pulse-dot dim"} />}
                <span className="muted" role="status">
                  {ended ? "Trace complete" : connected ? "Live" : reconnecting ? "Reconnecting…" : "Connecting…"}
                </span>
              </div>
            </div>
          </div>

          {liveIterations.length > 1 && (
            <div className="chip-row" role="group" aria-label="Run iteration">
              {liveIterations.map((i) => (
                <button
                  key={i.iteration_number}
                  type="button"
                  className="chip"
                  aria-pressed={selected === i.iteration_number}
                  onClick={() => setSelected(i.iteration_number)}
                >
                  Iteration {i.iteration_number}
                  {i.accepted !== null && <span className={`chip-dot ${i.accepted ? "ok" : "reject"}`} />}
                </button>
              ))}
            </div>
          )}

          {plan?.agents.length ? (
            <div className="graph-stage">
              <RunGraph plan={plan} statuses={statuses} />
            </div>
          ) : (
            <div className="graph-placeholder">
              <EmptyState icon={<IconGitBranch />} title={isActive ? "Waiting for the workflow" : "No workflow recorded"}
                description={isActive ? "The graph appears when the planner assigns agents." : "This iteration has no agent assignments to display."} />
            </div>
          )}
          {plan?.reasoning && (
            <div className="plan-reasoning-callout">
              <span className="plan-reasoning-tag">Planner reasoning</span>
              <span className="plan-reasoning-text">{plan.reasoning}</span>
            </div>
          )}

          {isActive && (
            <div className="card-actions">
              <div>
                {cancelError && <span className="error" role="alert">{cancelError}</span>}
                {confirmCancel && !cancelError && (
                  <span className="muted">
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
        <section className="card output-card">
          <div className="card-head">
            <h2 className="card-title">Final report</h2>
            {run.final_report && <CopyButton text={run.final_report} label="Copy" />}
          </div>
          {run.final_report ? (
            <div className="output-body">
              <ReportContent text={run.final_report} />
            </div>
          ) : (
            <EmptyState layout="inline" icon={<IconLayers />} title={isActive ? "Report pending" : "No report recorded"}
              description={isActive ? "The final report will appear here when it’s ready." : "There’s no final output available for this run."} />
          )}
        </section>
      </div>
      <aside className="run-inspector" aria-label="Run inspection">
        <section className="card event-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                Reviews
              </h2>
            </div>
          </div>
          {liveIterations.length === 0 ? (
            <EmptyState icon={<IconActivity />} title={isActive ? "Waiting for the first review" : "No reviews recorded"}
              description={isActive ? "The critic’s feedback appears after the first review." : "There’s no critic feedback available for this run."} />
          ) : (
            <div className="verdict-list">
              {liveIterations.map((i) => (
                <div key={i.iteration_number} className="verdict">
                  <div className="verdict-head">
                    <span className="verdict-iter-title">Iteration {i.iteration_number}</span>
                    {i.verdict ? (
                      <div className="verdict-status-wrap">
                        <span className="verdict-score-pill">
                          Score {Math.round((i.verdict.score ?? 0) * 10)}/100
                        </span>
                        <PassedBadge passed={i.verdict.passed ?? null} />
                      </div>
                    ) : (
                      <PassedBadge passed={null} />
                    )}
                  </div>
                  {i.verdict?.feedback && <p className="verdict-feedback">{i.verdict.feedback}</p>}
                  {i.report && (
                    <details className="report">
                      <summary>Iteration report</summary>
                      <div className="toolbar"><CopyButton text={i.report} label="Copy report" /></div>
                      <ReportContent text={i.report} />
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}

        </section>

        <section className="card event-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                Timeline
              </h2>
            </div>

            <div className="segment" role="group" aria-label="Timeline event type">
              {(["all", "agents", "verdicts"] as const).map((category) => (
                <button key={category} type="button" aria-pressed={eventCategory === category} onClick={() => setEventCategory(category)}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {filteredEvents.length === 0 ? (
            <EmptyState icon={<IconClock />} title={eventsFilteredOut ? "No matching events" : "No events recorded"}
              description={eventsFilteredOut ? "Choose another event type to see activity." : "This iteration has no timeline entries yet."}>
              {eventsFilteredOut && <button type="button" className="btn small" onClick={() => setEventCategory("all")}>Show all events</button>}
            </EmptyState>
          ) : (
            <ol className="timeline">
              {filteredEvents.map((e) => (
                <li key={e.id} className={`tl-item type-${e.type.replace(/\./g, "-")}`}>
                  <span className="tl-rail">
                    <span className="tl-dot" />
                    <span className="tl-line" />
                  </span>
                  <span className="event-label">{eventLabel(e)}</span>
                  <span className="event-summary">{eventSummary(e) || ""}</span>
                  <time className="event-ts" dateTime={new Date(e.ts * 1000).toISOString()}>{new Date(e.ts * 1000).toLocaleTimeString()}</time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}
