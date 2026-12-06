import type { Metadata } from "next";
import Link from "next/link";

import { NewRunForm } from "@/components/NewRunForm";
import { RunList } from "@/components/RunList";
import { IconArrowRight } from "@/components/icons";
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
      <header className="page-head">
        <div>
          <h1 className="page-title">Runs</h1>
          <p className="page-desc">Dispatch a task, follow the agents, and review the result.</p>
        </div>
        <Link href="/usage" className="btn ghost">View usage <IconArrowRight width={16} height={16} /></Link>
      </header>
      <div className="dispatch-stack">
        <NewRunForm />
        {usage && (
          <section className="run-strip" aria-label="Run activity, last 30 days">
            <p className="run-strip-title">Last 30 days</p>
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
