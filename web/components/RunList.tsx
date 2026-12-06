"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { EmptyState } from "./EmptyState";
import { IconActivity, IconArrowRight, IconRefresh, IconSearch } from "./icons";
import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "./StatusBadge";
import type { RunOut } from "@/lib/types";
import { asUtcTimestamp } from "@/lib/date";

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
  return params.size ? "/runs?" + params : "/runs";
}

export function RunList({ runs, total, page, pageSize, status, search }: RunListProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(search);
  const [viewChoice, setView] = useState<"table" | "cards" | null>(null);
  const [narrow, setNarrow] = useState(false);
  const view = viewChoice ?? (narrow ? "cards" : "table");
  const [refreshing, startTransition] = useTransition();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const filtered = Boolean(search || status);

  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <section className="data-panel" aria-labelledby="history-title">
      <header className="data-panel-header">
        <div className="data-panel-left">
          <h2 className="data-panel-title" id="history-title">Run history</h2>
          <span className="data-panel-count">{total.toLocaleString()} {total === 1 ? "run" : "runs"}</span>
        </div>
        <div className="data-panel-actions">
          <div className="view-toggle" role="group" aria-label="View mode">
            <button type="button" onClick={() => setView("table")} aria-pressed={view === "table"} aria-label="Table view" title="Table view">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 6h14M5 12h14M5 18h14" />
              </svg>
            </button>
            <button type="button" onClick={() => setView("cards")} aria-pressed={view === "cards"} aria-label="Card view" title="Card view">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" />
              </svg>
            </button>
          </div>
          <button type="button" className="btn ghost small" disabled={refreshing} onClick={() => startTransition(() => router.refresh())}>
            <IconRefresh width={14} height={14} /> {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      <div className="data-panel-controls">
        <div className="segment history-filters" role="group" aria-label="Filter by status">
          {FILTERS.map((filter) => (
            <button key={filter} type="button" aria-pressed={(status || "all") === filter} onClick={() => router.push(historyUrl(filter, search))}>
              {filter}
            </button>
          ))}
        </div>
        <form className="history-search" role="search" onSubmit={(event) => {
          event.preventDefault();
          router.push(historyUrl(status, searchInput.trim()));
        }}>
          <div className="search-field">
            <IconSearch width={16} height={16} />
            <input type="search" placeholder="Search task, model, or ID" aria-label="Search run history"
              value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          </div>
          <button type="submit" className="btn small">Search</button>
        </form>
      </div>

      {runs.length === 0 ? (
        <EmptyState icon={<IconActivity width={21} height={21} />}
          title={filtered ? "No matching runs" : "No runs yet"}
          description={filtered ? "Try a different search or status filter." : "Your agent workflows and their results will appear here."}>
          {filtered && <Link href="/runs" className="btn ghost small">Clear filters</Link>}
        </EmptyState>
      ) : view === "cards" ? (
        <div className="run-cards-grid">
          {runs.map((run) => (
            <Link key={run.id} href={"/runs/" + run.id} className="run-card-item">
              <div className="run-card-header">
                <code className="run-id">{"run_" + run.id.slice(0, 8)}</code>
                <StatusBadge status={run.status} />
              </div>
              <h3>{run.task}</h3>
              <div className="run-card-details">
                <span>{run.model ?? "Model pending"}</span>
                <PassedBadge passed={run.passed} />
              </div>
              <div className="run-card-footer">
                <time dateTime={asUtcTimestamp(run.created_at)} title={asUtcTimestamp(run.created_at)}>{formatRel(run.created_at)}</time>
                <span>{formatCost(run.total_cost)}</span>
                <IconArrowRight width={15} height={15} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="table-wrap history-table" tabIndex={0} role="region" aria-label="Scrollable run history">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Task</th><th scope="col">Status</th><th scope="col">Review</th>
                <th scope="col" className="numeric">Iterations</th><th scope="col" className="numeric">Tokens</th>
                <th scope="col" className="numeric">Cost</th><th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id}>
                  <td className="task-cell">
                    <Link href={"/runs/" + run.id} title={run.task}>{run.task}</Link>
                    <code className="run-id">{"run_" + run.id.slice(0, 8)}</code>
                  </td>
                  <td><StatusBadge status={run.status} /></td>
                  <td><PassedBadge passed={run.passed} /></td>
                  <td className="numeric">{run.iterations_completed}<span className="muted"> / {run.max_iterations}</span></td>
                  <td className="numeric">{formatTokens(run.total_tokens)}</td>
                  <td className="numeric">{formatCost(run.total_cost)}</td>
                  <td className="muted"><time dateTime={asUtcTimestamp(run.created_at)} title={asUtcTimestamp(run.created_at)}>{formatRel(run.created_at)}</time></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(totalPages > 1 || page > 1) && (
        <nav className="history-pagination" aria-label="Run history pages">
          <span>Page {page} of {totalPages}</span>
          <div className="toolbar">
            {page > 1 && <Link className="btn ghost small" href={historyUrl(status, search, Math.min(page - 1, totalPages))}>Previous</Link>}
            {page < totalPages && <Link className="btn ghost small" href={historyUrl(status, search, page + 1)}>Next</Link>}
          </div>
        </nav>
      )}
    </section>
  );
}
