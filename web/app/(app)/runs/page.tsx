import { NewRunForm } from "@/components/NewRunForm";
import { RunList } from "@/components/RunList";
import { fetchRuns } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunsPage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const data = await fetchRuns(params?.status, params?.search);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Runs</h1>
          <p className="page-desc">Multi-agent consensus synthesis and real-time execution DAG.</p>
        </div>
        <div className="system-status-indicator">
          <span className="system-status-dot" />
          <span className="system-status-text">Engine Active</span>
        </div>
      </header>

      <NewRunForm />
      <RunList runs={data.runs} total={data.total} />
    </div>
  );
}
