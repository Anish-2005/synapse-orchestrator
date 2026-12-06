"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "@/components/StatusBadge";
import type { RunOut } from "@/lib/types";
import { IconClock, IconRefresh } from "./icons";

const FILTERS = ["all", "running", "queued", "completed", "failed", "cancelled"] as const;

interface RunListProps {
  runs: RunOut[];
  total: number;
  page: number;
  pageSize: number;
  status: string;
  search: string;
}

function historyUrl(status: string, search: string, page = 1) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  if (search) params.set("search", search);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/runs?${params}` : "/runs";
}

export function RunList({ runs, total, page, pageSize, status, search }: RunListProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(search);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const filter = status || "all";
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => setSearchInput(search), [search]);

  return (
    <section className="runs-container">
      {/* Table / Grid Container */}
      <div className="data-panel">
        <div className="data-panel-header">
          <div className="data-panel-left">
            <span className="data-panel-title">History</span>
            <span className="data-panel-count">
              {total} {total === 1 ? "run" : "runs"}
            </span>
          </div>

          <div className="data-panel-actions">
            {/* View Switcher */}
            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={`view-toggle-btn${viewMode === "table" ? " active" : ""}`}
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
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
                aria-pressed={viewMode === "cards"}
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
          <div className="segment" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                className={filter === f ? "active" : ""}
                onClick={() => router.push(historyUrl(f, search))}
              >
                <span className="filter-name">{f}</span>
              </button>
            ))}
          </div>

          <form className="search-wrap" role="search" onSubmit={(event) => {
            event.preventDefault();
            router.push(historyUrl(status, searchInput.trim()));
          }}>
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
              placeholder="Search task, model, or ID"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search run history"
              className="search-input"
            />
            <button className="btn ghost small" type="submit">Search</button>
          </form>
        </div>

        {/* Content */}
        {runs.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <IconClock width={16} height={16} />
            </span>
            <div className="empty-title">
              {search || status ? "No matching runs" : "No runs yet"}
            </div>
            <div className="empty-sub">
              {search || status ? "Try another search or status." : "Submit a task to start your first run."}
            </div>
            {(search || status) && <Link className="btn ghost small" href="/runs">Clear filters</Link>}
          </div>
        ) : viewMode === "cards" ? (
          <div className="run-cards-grid">
            {runs.map((r) => {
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
                {runs.map((r) => {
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
        {(totalPages > 1 || page > 1) && (
          <nav className="data-panel-controls" aria-label="Run history pages">
            <span className="muted">Page {page} of {totalPages}</span>
            <div className="data-panel-actions">
              {page > 1 && <Link className="btn ghost small" href={historyUrl(status, search, Math.min(page - 1, totalPages))}>Previous</Link>}
              {page < totalPages && <Link className="btn ghost small" href={historyUrl(status, search, page + 1)}>Next</Link>}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
