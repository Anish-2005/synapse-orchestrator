import Link from "next/link";

import { LiveRunView } from "@/components/LiveRunView";
import { RunIdCopy } from "@/components/RunIdCopy";
import { ExportTraceButton } from "@/components/ExportTraceButton";
import { PassedBadge, StatusBadge, formatCost, formatDuration, formatTokens, formatTs } from "@/components/StatusBadge";
import { IconArrowLeft, IconClock, IconCoins, IconCpu, IconHash } from "@/components/icons";
import { fetchRun } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Link href="/runs" className="back-link" style={{ color: "inherit", textDecoration: "none" }}>
              <IconArrowLeft width={13} height={13} /> Runs
            </Link>
            <span style={{ opacity: 0.4 }}>/</span>
            <span className="mono muted">run_{run.id.slice(0, 8)}</span>
          </div>
          <h1 style={{ marginTop: 4 }}>{run.task}</h1>
        </div>
        <div className="toolbar" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <ExportTraceButton id={run.id} />
          <RunIdCopy id={run.id} />
        </div>
      </header>

      <section className="run-meta">
        <div className="meta-cell">
          <span className="meta-label">Status</span>
          <StatusBadge status={run.status} />
        </div>
        <div className="meta-cell">
          <span className="meta-label">Result</span>
          <PassedBadge passed={run.passed} />
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconCpu width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Model
          </span>
          <span className="meta-value">{run.model ?? "—"}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconHash width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Iterations
          </span>
          <span className="meta-value">
            {run.iterations_completed}
            <span className="muted">/{run.max_iterations}</span>
          </span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconHash width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Tokens
          </span>
          <span className="meta-value">{formatTokens(run.total_tokens)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconCoins width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Cost
          </span>
          <span className="meta-value">{formatCost(run.total_cost)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconClock width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Duration
          </span>
          <span className="meta-value">{formatDuration(run.started_at, run.finished_at)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Created</span>
          <span className="meta-value">{formatTs(run.created_at)}</span>
        </div>
      </section>

      {run.error && <div className="error card">{run.error}</div>}

      <LiveRunView run={run} />
    </div>
  );
}
