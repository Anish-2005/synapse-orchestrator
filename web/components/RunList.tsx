"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "@/components/StatusBadge";
import type { RunOut } from "@/lib/types";
import { IconClock, IconRefresh } from "./icons";

const FILTERS = ["all", "running", "queued", "completed", "failed", "cancelled"] as const;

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

  // Aggregate metrics
  const completedRuns = runs.filter((r) => r.status === "completed");
  const passedRuns = runs.filter((r) => r.passed === true);
  const successRate =
    completedRuns.length > 0 ? ((passedRuns.length / completedRuns.length) * 100).toFixed(1) : "100.0";
  const totalTokens = runs.reduce((acc, r) => acc + (r.total_tokens || 0), 0);
  const totalCost = runs.reduce((acc, r) => acc + (r.total_cost || 0), 0);

  return (
    <section className="runs-container">
      {/* Precision Telemetry Ribbon */}
      <div className="metrics-ribbon">
        <div className="metric-tile">
          <span className="metric-tile-label">Total Orchestrations</span>
          <span className="metric-tile-val">{total}</span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Critic Pass Rate</span>
          <span className="metric-tile-val" style={{ color: "var(--green)" }}>
            {successRate}%
          </span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Compute Processed</span>
          <span className="metric-tile-val" style={{ color: "var(--cyan)" }}>
            {formatTokens(totalTokens)} <span className="metric-tile-unit">tokens</span>
          </span>
        </div>
        <div className="metric-tile">
          <span className="metric-tile-label">Estimated Spend</span>
          <span className="metric-tile-val" style={{ color: "var(--text)" }}>
            {formatCost(totalCost)} <span className="metric-tile-unit">USD</span>
          </span>
        </div>
      </div>

      {/* Table / Grid Container */}
      <div className="data-panel">
        <div className="data-panel-header">
          <div className="data-panel-left">
            <span className="data-panel-title">Execution History</span>
            <span className="data-panel-count">
              {visible.length} of {total} records
            </span>
          </div>

          <div className="data-panel-actions">
            {/* View Switcher */}
            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={`view-toggle-btn${viewMode === "table" ? " active" : ""}`}
                onClick={() => setViewMode("table")}
                title="Table view"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <button
                type="button"
                className={`view-toggle-btn${viewMode === "cards" ? " active" : ""}`}
                onClick={() => setViewMode("cards")}
                title="Grid view"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
              </button>
            </div>

            <button className="btn ghost small" onClick={() => router.refresh()}>
              <IconRefresh width={13} height={13} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="data-panel-controls">
          <div className="segment" role="tablist" aria-label="Filter runs">
            {FILTERS.map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                className={filter === f ? "active" : ""}
                onClick={() => setFilter(f)}
              >
                <span className="filter-name">{f}</span>
                <span className="filter-count">{counts(f)}</span>
              </button>
            ))}
          </div>

          <div className="search-wrap">
            <svg
              className="search-icon"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              placeholder="Search by objective, model, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter runs"
              className="search-input"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="search-clear-btn"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {visible.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <IconClock width={16} height={16} />
            </span>
            <div className="empty-title">
              {search ? `No executions matching "${search}"` : "No orchestration records found"}
            </div>
            <div className="empty-sub">
              {search
                ? "Check your filter query or clear the search criteria."
                : "Submit a mission objective above to execute your first agent cluster."}
            </div>
            {search && (
              <button
                type="button"
                className="btn ghost small"
                onClick={() => setSearch("")}
                style={{ marginTop: 10 }}
              >
                Clear filter
              </button>
            )}
          </div>
        ) : viewMode === "cards" ? (
          <div className="run-cards-grid">
            {visible.map((r) => {
              const pct =
                r.max_iterations > 0
                  ? Math.min(100, Math.round((r.iterations_completed / r.max_iterations) * 100))
                  : 0;
              return (
                <Link key={r.id} href={`/runs/${r.id}`} className={`run-card-item status-${r.status}`}>
                  <div className="run-card-header">
                    <span className="mono muted" style={{ fontSize: "11px" }}>
                      run_{r.id.slice(0, 8)}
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
                    <div className="run-progress-track">
                      <div className="run-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}

                  <div className="run-card-meta">
                    <div className="run-card-chips">
                      <span className="mono" style={{ fontSize: "11px" }}>
                        iter {r.iterations_completed}/{r.max_iterations}
                      </span>
                      {r.model && (
                        <span className="mono muted" style={{ fontSize: "11px" }}>
                          {r.model.split("/").pop()}
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <span className="mono">{formatCost(r.total_cost)}</span>
                      <span title={r.created_at}>{formatRel(r.created_at)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: "42%" }}>Objective</th>
                  <th>Status</th>
                  <th>Result</th>
                  <th>Iteration</th>
                  <th>Tokens</th>
                  <th>Cost</th>
                  <th>Created</th>
                  <th style={{ width: "60px", textAlign: "right" }} />
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const pct =
                    r.max_iterations > 0
                      ? Math.min(100, Math.round((r.iterations_completed / r.max_iterations) * 100))
                      : 0;
                  return (
                    <tr
                      key={r.id}
                      className="clickable"
                      onClick={() => router.push(`/runs/${r.id}`)}
                    >
                      <td className="task-cell">
                        <Link
                          href={`/runs/${r.id}`}
                          className="task-cell-link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {r.task}
                        </Link>
                        <span className="task-cell-id mono">run_{r.id.slice(0, 8)}</span>
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td>
                        <PassedBadge passed={r.passed} />
                      </td>
                      <td className="mono">
                        {r.iterations_completed}
                        <span className="muted">/{r.max_iterations}</span>
                        {r.status === "running" && (
                          <div
                            className="run-progress-track inline"
                            title={`${pct}% completed`}
                          >
                            <div className="run-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </td>
                      <td className="mono">{formatTokens(r.total_tokens)}</td>
                      <td className="mono">{formatCost(r.total_cost)}</td>
                      <td className="muted" title={r.created_at}>
                        {formatRel(r.created_at)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <span className="row-action-link">Open →</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
