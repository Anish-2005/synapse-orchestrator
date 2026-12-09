export const RUN_FILTERS = ["all", "running", "queued", "completed", "failed", "cancelled"] as const;
export const USAGE_PERIODS = [7, 30, 90] as const;

export function runFilters({ status, search, page }: { status?: string | null; search?: string | null; page?: string | null }) {
  const requestedPage = Number(page ?? 1);
  return {
    status: typeof status === "string" && status !== "all" ? status : "",
    search: typeof search === "string" ? search.trim() : "",
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  };
}

export function runListPath(status: string, search: string, page: number) {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  return "/api/v1/runs?" + query.toString();
}

export function usagePeriod(raw?: string | null): number {
  return USAGE_PERIODS.find((period) => period === Number(raw)) ?? 30;
}

export function usagePath(days: number) {
  return "/api/v1/usage/summary?days=" + days;
}
