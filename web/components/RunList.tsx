"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "@/components/StatusBadge";
import type { RunOut } from "@/lib/types";
import { IconActivity, IconClock, IconCpu, IconLayers, IconRefresh } from "./icons";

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
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  const visible = runs
    .filter((r) => matches(r, filter))
    .filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.task.toLowerCase().includes(q) ||
        (r.model && r.model.toLowerCase().includes(q)) ||
        r.id.toLowerCase().includes(q)
      );
    });

  const counts = (f: (typeof FILTERS)[number]) => runs.filter((r) => matches(r, f)).length;

  // Aggregate metrics across recorded runs
  const completedRuns = runs.filter((r) => r.status === "completed");
  const passedRuns = runs.filter((r) => r.passed === true);
  const successRate =
    completedRuns.length > 0 ? Math.round((passedRuns.length / completedRuns.length) * 100) : 100;
  const totalTokens = runs.reduce((acc, r) => acc + (r.total_tokens || 0), 0);
  const totalCost = runs.reduce((acc, r) => acc + (r.total_cost || 0), 0);

  return (
    <motion.section
      className="card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: 0.05 }}
    >
      {/* Metrics Ribbon */}
      <div className="metrics-ribbon">
        <div className="metric-tile">
          <span className="metric-tile-label">Total Runs</span>
          <span className="metric-tile-val">{total}</span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Critic Pass Rate</span>
          <span className="metric-tile-val" style={{ color: "var(--green)" }}>
            {successRate}%
          </span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Total Compute</span>
          <span className="metric-tile-val" style={{ color: "var(--cyan)" }}>
            {formatTokens(totalTokens)}
          </span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Est. Spend</span>
          <span className="metric-tile-val" style={{ color: "var(--violet)" }}>
            {formatCost(totalCost)}
          </span>
        </div>
      </div>

      <div className="card-head">
        <div>
          <div className="card-title">
            <span className="card-title-icon">
              <IconActivity width={15} height={15} />
            </span>
            Recent runs
          </div>
          <div className="card-desc">
            {total} run{total === 1 ? "" : "s"} recorded
            {search && ` · ${visible.length} matching "${search}"`}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          {/* View toggle */}
          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-toggle-btn${viewMode === "table" ? " active" : ""}`}
              onClick={() => setViewMode("table")}
              title="Table view"
              aria-pressed={viewMode === "table"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className={`view-toggle-btn${viewMode === "cards" ? " active" : ""}`}
              onClick={() => setViewMode("cards")}
              title="Card grid view"
              aria-pressed={viewMode === "cards"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </button>
          </div>

          <button className="btn ghost small" onClick={() => router.refresh()}>
            <IconRefresh width={14} height={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          alignItems: "center",
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <div className="segment" role="tablist" aria-label="Filter runs" style={{ marginBottom: 0 }}>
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

        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <input
            type="search"
            placeholder="Search by task, model, or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter runs by keyword"
            style={{
              width: "100%",
              padding: "0.45rem 2rem 0.45rem 0.85rem",
              borderRadius: "var(--r-sm)",
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontSize: "0.83rem",
              outline: "none",
              transition: "border-color var(--d-fast) var(--ease)",
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              style={{
                position: "absolute",
                right: "0.5rem",
                top: "50%",
                transform: "translateY(-50%)",
                background: "transparent",
                border: "none",
                color: "var(--muted)",
                cursor: "pointer",
                fontSize: "0.9rem",
                padding: "0.2rem",
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {visible.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <IconClock width={18} height={18} />
          </span>
          <strong style={{ color: "var(--text-dim)" }}>
            {search ? `No runs matching "${search}"` : "No runs recorded yet."}
          </strong>
          <br />
          {search ? (
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setSearch("")}
              style={{ marginTop: "0.75rem" }}
            >
              Clear search filter
            </button>
          ) : (
            <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
              Submit a task prompt above to assemble and execute your agent team.
            </span>
          )}
        </div>
      ) : viewMode === "cards" ? (
        /* Card Grid View */
        <div className="run-cards-grid">
          {visible.map((r, i) => {
            const pct =
              r.max_iterations > 0
                ? Math.min(100, Math.round((r.iterations_completed / r.max_iterations) * 100))
                : 0;
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: i * 0.02 }}
              >
                <Link href={`/runs/${r.id}`} className={`run-card-item status-${r.status}`}>
                  <div className="run-card-header">
                    <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                      #{r.id.slice(0, 8)}
                    </span>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <StatusBadge status={r.status} />
                      <PassedBadge passed={r.passed} />
                    </div>
                  </div>

                  <div className="run-card-task" title={r.task}>
                    {r.task}
                  </div>

                  {r.status === "running" && (
                    <div style={{ marginBottom: "10px" }}>
                      <div
                        style={{
                          height: "3px",
                          width: "100%",
                          background: "var(--surface-3)",
                          borderRadius: "2px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${pct}%`,
                            background: "var(--grad)",
                            transition: "width 0.3s ease",
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="run-card-meta">
                    <div className="run-card-chips">
                      <span
                        className="mono"
                        style={{
                          background: "var(--surface-3)",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          fontSize: "0.72rem",
                        }}
                      >
                        iter {r.iterations_completed}/{r.max_iterations}
                      </span>
                      {r.model && (
                        <span
                          className="mono muted"
                          style={{ fontSize: "0.72rem" }}
                          title={`Model: ${r.model}`}
                        >
                          {r.model.split("/").pop()}
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <span className="mono" style={{ color: "var(--text-dim)" }}>
                        {formatCost(r.total_cost)}
                      </span>
                      <span title={r.created_at}>{formatRel(r.created_at)}</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* Table View */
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
                    transition={{ duration: 0.25, delay: 0.03 + i * 0.015 }}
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
