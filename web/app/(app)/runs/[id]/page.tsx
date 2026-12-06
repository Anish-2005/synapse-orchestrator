import Link from "next/link";
import { notFound } from "next/navigation";

import { LiveRunView } from "@/components/LiveRunView";
import { RunIdCopy } from "@/components/RunIdCopy";
import { ExportTraceButton } from "@/components/ExportTraceButton";
import { PassedBadge, StatusBadge, formatCost, formatDuration, formatTokens, formatTs } from "@/components/StatusBadge";
import { IconArrowLeft } from "@/components/icons";
import { ApiError, fetchRun } from "@/lib/server";

export const metadata = { title: "Run detail" };
export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const stats = [
    ["Model", run.model ?? "—"],
    ["Iterations", run.iterations_completed + " / " + run.max_iterations],
    ["Tokens", formatTokens(run.total_tokens)],
    ["Estimated cost", formatCost(run.total_cost)],
    ["Duration", formatDuration(run.started_at, run.finished_at)],
    ["Created", formatTs(run.created_at)],
  ];

  return (
    <div className="page run-detail-page">
      <Link href="/runs" className="back-link"><IconArrowLeft width={15} height={15} /> All runs</Link>
      <header className="page-head run-head">
        <div>
          <div className="run-identity">
            <span className="mono muted">run_{run.id.slice(0, 8)}</span>
            <StatusBadge status={run.status} />
            {run.passed !== null && <PassedBadge passed={run.passed} />}
          </div>
          <h1 className="page-title">{run.task}</h1>
        </div>
        <div className="toolbar">
          <RunIdCopy id={run.id} />
          <ExportTraceButton id={run.id} />
        </div>
      </header>
      <dl className="run-meta" aria-label="Run metrics">
        {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {run.error && <div className="error" role="alert">{run.error}</div>}
      <LiveRunView run={run} />
    </div>
  );
}
