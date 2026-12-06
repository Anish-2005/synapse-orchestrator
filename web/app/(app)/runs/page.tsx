import type { Metadata } from "next";

import { NewRunForm } from "@/components/NewRunForm";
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
  const running = usage?.per_status.find((item) => item.status === "running")?.runs ?? 0;
  const queued = usage?.per_status.find((item) => item.status === "queued")?.runs ?? 0;

  return (
    <div className="page runs-page">
      <header className="page-head"><h1 className="page-title">Runs</h1></header>
      <div className={usage ? "dispatch-stack" : "dispatch-stack single"}>
        <NewRunForm />
        {usage && (
          <section className="run-strip" aria-label="Run activity, last 30 days">
            <header><h2>Activity</h2><span>Last 30 days</span></header>
            <dl>
              <div><dt>Running</dt><dd>{running.toLocaleString("en")}</dd></div>
              <div><dt>Queued</dt><dd>{queued.toLocaleString("en")}</dd></div>
              <div><dt>Accepted</dt><dd>{usage.runs_passed.toLocaleString("en")}</dd></div>
              <div><dt>Total runs</dt><dd>{usage.total_runs.toLocaleString("en")}</dd></div>
            </dl>
          </section>
        )}
      </div>
      <RunList runs={data.runs} total={data.total} page={data.page} pageSize={data.page_size} status={status} search={search} />
    </div>
  );
}
