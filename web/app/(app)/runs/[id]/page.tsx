import Link from "next/link";

import { LiveRunView } from "@/components/LiveRunView";
import { RunIdCopy } from "@/components/RunIdCopy";
import { ExportTraceButton } from "@/components/ExportTraceButton";
import { PassedBadge, StatusBadge, formatCost, formatDuration, formatTokens, formatTs } from "@/components/StatusBadge";
import { IconArrowLeft } from "@/components/icons";
import { fetchRun } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id);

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

      <section className="run-meta-strip">
        <div className="meta-item">
          <StatusBadge status={run.status} />
          <PassedBadge passed={run.passed} />
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Model</span>
          <span className="meta-item-val">{run.model ?? "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Iterations</span>
          <span className="meta-item-val">
            {run.iterations_completed}<span className="muted">/{run.max_iterations}</span>
          </span>
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Tokens</span>
          <span className="meta-item-val">{formatTokens(run.total_tokens)}</span>
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Cost</span>
          <span className="meta-item-val">{formatCost(run.total_cost)}</span>
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Duration</span>
          <span className="meta-item-val">{formatDuration(run.started_at, run.finished_at)}</span>
        </div>
        <div className="meta-item">
          <span className="meta-item-label">Created</span>
          <span className="meta-item-val">{formatTs(run.created_at)}</span>
        </div>
      </section>

      {run.error && <div className="error card">{run.error}</div>}

      <LiveRunView run={run} />
    </div>
  );
}
