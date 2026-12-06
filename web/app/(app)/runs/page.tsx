import type { Metadata } from "next";

import { NewRunForm } from "@/components/NewRunForm";
import { RunActivitySummary } from "@/components/RunActivitySummary";
import { RunList } from "@/components/RunList";
import { fetchRuns, fetchUsage } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Runs" };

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
  const [data, usage] = await Promise.all([
    fetchRuns(status, search, page),
    fetchUsage(30).catch(() => null),
  ]);

  return (
    <div className="page runs-page">
      <header className="page-head"><h1 className="page-title">Runs</h1></header>
      <div className={usage ? "dispatch-stack" : "dispatch-stack single"}>
        <NewRunForm />
        {usage && <RunActivitySummary usage={usage} />}
      </div>
      <RunList runs={data.runs} total={data.total} page={data.page} pageSize={data.page_size} status={status} search={search} />
    </div>
  );
}
