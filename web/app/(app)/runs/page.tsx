import { NewRunForm } from "@/components/NewRunForm";
import { RunList } from "@/components/RunList";
import { fetchRuns } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function RunsPage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const params = await searchParams;
  const requestedPage = Number(params?.page ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const search = typeof params?.search === "string" ? params.search.trim() : "";
  const status = typeof params?.status === "string" && params.status !== "all" ? params.status : "";
  const data = await fetchRuns(status, search, page);

  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page-title">Runs</h1>
      </header>

      <NewRunForm />
      <RunList runs={data.runs} total={data.total} page={data.page} pageSize={data.page_size} status={status} search={search} />
    </div>
  );
}
