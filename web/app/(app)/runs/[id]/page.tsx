import Link from "next/link";
import { notFound } from "next/navigation";

import { LiveRunView } from "@/components/LiveRunView";
import { RunIdCopy } from "@/components/RunIdCopy";
import { ExportTraceButton } from "@/components/ExportTraceButton";
import { PassedBadge, StatusBadge, formatCost, formatDuration, formatTokens, formatTs } from "@/components/StatusBadge";
import { IconArrowLeft } from "@/components/icons";
import { ApiError, fetchRun } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">
            <Link href="/runs" className="back-link">
              <IconArrowLeft width={13} height={13} />
              <span>Runs</span>
            </Link>
            <span className="crumb-sep">/</span>
            <span className="mono muted">run_{run.id.slice(0, 8)}</span>
          </div>
          <h1 className="page-title" style={{ marginTop: 4 }}>{run.task}</h1>
        </div>
        <div className="toolbar" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <ExportTraceButton id={run.id} />
          <RunIdCopy id={run.id} />
        </div>
      </header>

      <div className="run-meta-bar">
        <div className="run-meta-badges">
          <StatusBadge status={run.status} />
          <PassedBadge passed={run.passed} />
        </div>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item">
          <span>Model</span>
          <strong>{run.model ?? "—"}</strong>
        </span>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item">
          <span>Iterations</span>
          <strong>{run.iterations_completed}/{run.max_iterations}</strong>
        </span>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item">
          <span>Tokens</span>
          <strong>{formatTokens(run.total_tokens)}</strong>
        </span>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item">
          <span>Cost</span>
          <strong>{formatCost(run.total_cost)}</strong>
        </span>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item">
          <span>Duration</span>
          <strong>{formatDuration(run.started_at, run.finished_at)}</strong>
        </span>
        <span className="run-meta-dot">·</span>
        <span className="run-meta-item mono muted">
          {formatTs(run.created_at)}
        </span>
      </div>

      {run.error && <div className="error card">{run.error}</div>}

      <LiveRunView run={run} />
    </div>
  );
}
