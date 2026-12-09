"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "./EmptyState";
import { IconActivity, IconAlert, IconArrowRight, IconRefresh, IconSearch, IconX } from "./icons";
import { SelectControl } from "./SelectControl";
import { PassedBadge, StatusBadge, formatCost, formatRel, formatTokens } from "./StatusBadge";
import type { RunListOut } from "@/lib/types";
import { asUtcTimestamp } from "@/lib/date";
import { pushViewUrl, useInPlaceRequest } from "@/lib/useInPlaceRequest";
import { RUN_FILTERS, runFilters, runListPath } from "@/lib/view-queries";

function historyUrl(status: string, search: string, page = 1) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  if (search) params.set("search", search);
  if (page > 1) params.set("page", String(page));
  return params.size ? "/runs?" + params : "/runs";
}

export function RunList({ initialData, initialUrl }: { initialData: RunListOut; initialUrl: string }) {
  const params = useSearchParams();
  const { status, search, page: requestedPage } = runFilters({ status: params.get("status"), search: params.get("search"), page: params.get("page") });
  const { data, pending, error, refresh } = useInPlaceRequest(runListPath(status, search, requestedPage), initialUrl, initialData);
  const { runs, total, page, page_size: pageSize } = data;
  const [searchInput, setSearchInput] = useState(search);
  const searchField = useRef<HTMLInputElement>(null);
  const [viewChoice, setView] = useState<"table" | "cards" | null>(null);
  const [narrow, setNarrow] = useState(false);
  const view = viewChoice ?? (narrow ? "cards" : "table");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const filtered = Boolean(search || status);
  const activeFilter = status || "all";

  function clearSearch() {
    setSearchInput("");
    if (search) pushViewUrl(historyUrl(status, ""));
    searchField.current?.focus();
  }

  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <section className="run-history" aria-labelledby="history-title">
      <header className="history-header">
        <div className="history-heading">
          <h2 id="history-title">Run history</h2>
          <span className="history-count" role="status">{pending ? "Updating…" : error ? "Previous results" : total.toLocaleString() + (total === 1 ? " run" : " runs")}</span>
        </div>
        <div className="history-actions">
          <div className="segment segment-icons" role="group" aria-label="View mode">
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
          <button type="button" className="btn icon ghost history-refresh" aria-label="Refresh runs" title="Refresh runs" disabled={pending} onClick={refresh}>
            <IconRefresh width={17} height={17} />
          </button>
        </div>
      </header>

      <div className="history-controls">
        <div className="history-filters" role="group" aria-label="Filter by status">
          {RUN_FILTERS.map((filter) => (
            <button key={filter} type="button" aria-pressed={activeFilter === filter} onClick={() => pushViewUrl(historyUrl(filter, search))}>
              {filter}
            </button>
          ))}
        </div>
        <SelectControl className="history-status-select" aria-label="Filter by status" value={activeFilter}
          onChange={(event) => pushViewUrl(historyUrl(event.target.value, search))}>
          {RUN_FILTERS.map((filter) => (
            <option key={filter} value={filter}>{filter === "all" ? "All statuses" : filter.charAt(0).toUpperCase() + filter.slice(1)}</option>
          ))}
        </SelectControl>
        <form className="control-frame history-search" role="search" onSubmit={(event) => {
          event.preventDefault();
          pushViewUrl(historyUrl(status, searchInput.trim()));
        }}>
          <IconSearch className="history-search-icon" width={16} height={16} />
          <input ref={searchField} type="search" placeholder="Search task, model, or ID" aria-label="Search run history"
            value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          {(searchInput || search) && (
            <button type="button" className="control-action" onClick={clearSearch} aria-label="Clear search" title="Clear search">
              <IconX width={14} height={14} />
            </button>
          )}
          <button type="submit" className="history-search-submit" aria-label="Search" title="Search">
            <span>Search</span><IconSearch width={15} height={15} />
          </button>
        </form>
      </div>

      {error && runs.length > 0 && <p className="error history-error" role="alert">Couldn’t update run history. Use Refresh to try again.</p>}
      {runs.length === 0 ? (
        <div className="history-empty" aria-busy={pending}>
          {pending ? (
            <EmptyState icon={<span className="spinner" />} title="Updating run history" />
          ) : error ? (
            <EmptyState icon={<IconAlert />} title="Run history couldn’t load" description="Refresh the list to try again.">
              <button type="button" className="btn small" onClick={refresh}><IconRefresh width={14} height={14} /> Try again</button>
            </EmptyState>
          ) : filtered ? (
            <EmptyState icon={<IconSearch />} title="No matching runs" description="Change the status or search term to broaden your results.">
              <button type="button" className="btn small" onClick={() => pushViewUrl("/runs")}>Clear filters</button>
            </EmptyState>
          ) : (
            <EmptyState icon={<IconActivity />} title="No runs yet" description="Start your first run to track its progress and review the results here.">
              <a href="#task-input" className="btn small">Go to new run <IconArrowRight width={14} height={14} /></a>
            </EmptyState>
          )}
        </div>
      ) : view === "cards" ? (
        <div className="run-cards-grid" aria-busy={pending}>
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
        <div className="table-wrap history-table" tabIndex={0} role="region" aria-label="Scrollable run history" aria-busy={pending}>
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
            {page > 1 && <button type="button" className="btn ghost small" disabled={pending || Boolean(error)} onClick={() => pushViewUrl(historyUrl(status, search, Math.min(page - 1, totalPages)))}>Previous</button>}
            {page < totalPages && <button type="button" className="btn ghost small" disabled={pending || Boolean(error)} onClick={() => pushViewUrl(historyUrl(status, search, page + 1))}>Next</button>}
          </div>
        </nav>
      )}
    </section>
  );
}
