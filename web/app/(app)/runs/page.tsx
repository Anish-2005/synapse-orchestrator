import type { Metadata } from "next";

import { NewRunForm } from "@/components/NewRunForm";
import { PageHeading } from "@/components/PageHeading";
import { RunActivitySummary } from "@/components/RunActivitySummary";
import { RunList } from "@/components/RunList";
import { fetchRuns, fetchUsage } from "@/lib/server";
import { runFilters, runListPath } from "@/lib/view-queries";
import { IconActivity } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Runs" };

export default async function RunsPage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const { status, search, page } = runFilters(await searchParams ?? {});
  const [data, usage] = await Promise.all([
    fetchRuns(status, search, page),
    fetchUsage(30).catch(() => null),
  ]);

  return (
    <div className="page runs-page">
      <PageHeading title="Runs" icon={<IconActivity width={19} height={19} />} />
      <div className={usage ? "dispatch-stack" : "dispatch-stack single"}>
        <NewRunForm />
        {usage && <RunActivitySummary usage={usage} />}
      </div>
      <RunList initialData={data} initialUrl={runListPath(status, search, page)} />
    </div>
  );
}
