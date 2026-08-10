import { LiveRunView } from "@/components/LiveRunView";
import { PassedBadge, StatusBadge, formatCost, formatTokens, formatTs } from "@/components/StatusBadge";
import { fetchRun } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{run.task}</h1>
          <p className="sub mono">{run.id}</p>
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
          <span className="meta-label">Model</span>
          <span className="mono">{run.model ?? "—"}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Iterations</span>
          <span className="mono">{run.iterations_completed}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Tokens</span>
          <span className="mono">{formatTokens(run.total_tokens)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Cost</span>
          <span className="mono">{formatCost(run.total_cost)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Created</span>
          <span className="muted">{formatTs(run.created_at)}</span>
        </div>
      </section>

      {run.error && <div className="error card">{run.error}</div>}

      <LiveRunView run={run} />
    </div>
  );
}
