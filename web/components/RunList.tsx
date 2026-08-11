"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "@/components/StatusBadge";
import type { RunOut } from "@/lib/types";
import { IconActivity, IconClock, IconRefresh } from "./icons";

const FILTERS = ["all", "running", "queued", "completed", "failed", "cancelled"] as const;

const EASE = [0.16, 1, 0.3, 1] as const;

function matches(run: RunOut, filter: (typeof FILTERS)[number]): boolean {
  if (filter === "all") return true;
  if (filter === "running") return run.status === "running" || run.status === "queued";
  return run.status === filter;
}

export function RunList({ runs, total }: { runs: RunOut[]; total: number }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const visible = runs.filter((r) => matches(r, filter));
  const counts = (f: (typeof FILTERS)[number]) => runs.filter((r) => matches(r, f)).length;

  return (
    <motion.section
      className="card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: 0.05 }}
    >
      <div className="card-head">
        <div>
          <div className="card-title">
            <span className="card-title-icon">
              <IconActivity width={15} height={15} />
            </span>
            Recent runs
          </div>
          <div className="card-desc">{total} run{total === 1 ? "" : "s"} recorded</div>
        </div>
        <button className="btn ghost small" onClick={() => router.refresh()}>
          <IconRefresh width={14} height={14} /> Refresh
        </button>
      </div>

      <div className="segment" role="tablist" aria-label="Filter runs" style={{ marginBottom: 16 }}>
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : f}
            <span className="seg-count">{counts(f)}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <IconClock width={18} height={18} />
          </span>
          <strong style={{ color: "var(--text-dim)" }}>No runs here yet.</strong>
          <br />
          Submit a task above and your agent team will start assembling.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Result</th>
                <th>Iterations</th>
                <th>Tokens</th>
                <th>Cost</th>
                <th>Created</th>
                <th className="row-actions" style={{ width: 0 }} />
              </tr>
            </thead>
            <tbody>
              {visible.map((r, i) => {
                const pct =
                  r.max_iterations > 0
                    ? Math.min(100, Math.round((r.iterations_completed / r.max_iterations) * 100))
                    : 0;
                return (
                  <motion.tr
                    key={r.id}
                    className="clickable"
                    onClick={() => router.push(`/runs/${r.id}`)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.05 + i * 0.02 }}
                  >
                    <td className="task-cell">
                      <Link href={`/runs/${r.id}`} onClick={(e) => e.stopPropagation()}>
                        {r.task}
                      </Link>
                      <span className="row-id mono muted">{r.id.slice(0, 8)}</span>
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>
                      <PassedBadge passed={r.passed} />
                    </td>
                    <td>
                      {r.iterations_completed}
                      <span className="muted">/{r.max_iterations}</span>
                      {r.status === "running" && (
                        <span
                          className="progress"
                          style={{ marginLeft: 8, verticalAlign: 1 }}
                          title={`${r.iterations_completed}/${r.max_iterations} iterations`}
                        >
                          <span style={{ width: `${pct}%` }} />
                        </span>
                      )}
                    </td>
                    <td className="mono">{formatTokens(r.total_tokens)}</td>
                    <td className="mono">{formatCost(r.total_cost)}</td>
                    <td className="muted" title={r.created_at}>
                      {formatRel(r.created_at)}
                    </td>
                    <td className="row-actions row-reveal">
                      <button
                        className="btn ghost small"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/runs/${r.id}`);
                        }}
                      >
                        Open
                      </button>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  );
}
