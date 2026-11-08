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
        <h1 className="page-title">Runs</h1>
      </header>

      <NewRunForm />
      <RunList runs={data.runs} total={data.total} />
    </div>
  );
}
