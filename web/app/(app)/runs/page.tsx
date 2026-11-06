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
          <div className="page-eyebrow">Orchestration</div>
          <h1>Runs</h1>
          <p className="sub">
            Submit a task; Synapse designs a bespoke agent team and re-architects it until the
            Critic passes.
          </p>
        </div>
      </header>
      <NewRunForm />
      <RunList runs={data.runs} total={data.total} />
    </div>
  );
}
