import type { Metadata } from "next";

import { MetricCard } from "@/components/MetricCard";
import { NewRunForm } from "@/components/NewRunForm";
import { RunList } from "@/components/RunList";
import { formatCost } from "@/components/StatusBadge";
import { IconActivity, IconCheckCircle, IconClock, IconCoins } from "@/components/icons";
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
  const active = usage?.per_status.reduce((count, item) =>
    count + (item.status === "running" || item.status === "queued" ? item.runs : 0), 0);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Runs</h1>
          <p className="page-desc">Start an agent workflow and track it from planning through review.</p>
        </div>
      </header>

      {usage && (
        <section className="stat-grid" aria-label="Run activity over the last 30 days">
          <MetricCard label="Total runs" value={usage.total_runs.toLocaleString()} detail="Last 30 days" icon={<IconActivity width={16} height={16} />} />
          <MetricCard label="Active runs" value={active} detail="Queued or running" icon={<IconClock width={16} height={16} />} />
          <MetricCard label="Accepted" value={usage.runs_passed.toLocaleString()} detail="Passed review" icon={<IconCheckCircle width={16} height={16} />} />
          <MetricCard label="Estimated cost" value={formatCost(usage.total_cost)} detail="USD · last 30 days" icon={<IconCoins width={16} height={16} />} />
        </section>
      )}
      <NewRunForm />
      <RunList runs={data.runs} total={data.total} page={data.page} pageSize={data.page_size} status={status} search={search} />
    </div>
  );
}
