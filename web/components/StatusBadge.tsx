export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge status-${status}`}>{status.toUpperCase()}</span>;
}

export function PassedBadge({ passed }: { passed: boolean | null }) {
  if (passed === null) return <span className="badge muted">—</span>;
  return <span className={`badge ${passed ? "ok" : "reject"}`}>{passed ? "PASS" : "FAIL"}</span>;
}

export function formatTs(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`;
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}
