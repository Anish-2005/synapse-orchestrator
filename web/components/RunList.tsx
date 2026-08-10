"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PassedBadge, StatusBadge, formatCost, formatTs, formatTokens } from "@/components/StatusBadge";
import type { RunOut } from "@/lib/types";

const FILTERS = ["all", "running", "queued", "completed", "failed", "cancelled"] as const;

export function RunList({ runs, total }: { runs: RunOut[]; total: number }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const visible =
    filter === "all" || filter === "running"
      ? runs.filter((r) => (filter === "all" ? true : ["running", "queued"].includes(r.status)))
      : runs.filter((r) => r.status === filter);

  return (
    <section className="card">
      <div className="card-head">
        <h2>History</h2>
        <span className="muted">{total} total</span>
        <button className="btn ghost small" onClick={() => router.refresh()}>
          Refresh
        </button>
      </div>
      <div className="chip-row">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`chip${filter === f ? " active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="empty">No runs yet. Start one above.</p>
      ) : (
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
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => router.push(`/runs/${r.id}`)}>
                <td className="task-cell">
                  <Link href={`/runs/${r.id}`} onClick={(e) => e.stopPropagation()}>
                    {r.task}
                  </Link>
                  <span className="muted mono">{r.id.slice(0, 8)}</span>
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td>
                  <PassedBadge passed={r.passed} />
                </td>
                <td>{r.iterations_completed}</td>
                <td className="mono">{formatTokens(r.total_tokens)}</td>
                <td className="mono">{formatCost(r.total_cost)}</td>
                <td className="muted">{formatTs(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
