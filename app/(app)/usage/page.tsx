import { UsageDashboard } from "@/components/UsageDashboard";
import { fetchUsage } from "@/lib/server";
import { usagePeriod } from "@/lib/view-queries";

export const metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

export default async function UsagePage({ searchParams }: { searchParams?: Promise<{ days?: string }> }) {
  const params = await searchParams;
  const usage = await fetchUsage(usagePeriod(params?.days));
  return <UsageDashboard initialUsage={usage} />;
}
