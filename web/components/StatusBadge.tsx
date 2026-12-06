import { asUtcTimestamp } from "@/lib/date";

export function StatusBadge({ status }: { status: string }) {
  const norm = status.toLowerCase();
  const label = norm.charAt(0).toUpperCase() + norm.slice(1);
  return (
    <span className={`status-pill status-${norm}`}>
      <span className="status-dot" />
      <span className="status-text">{label}</span>
    </span>
  );
}

export function PassedBadge({ passed }: { passed: boolean | null }) {
  if (passed === null) {
    return (
      <span className="status-pill status-neutral">
        <span className="status-dot" />
        <span className="status-text">Pending</span>
      </span>
    );
  }
  return (
    <span className={`status-pill ${passed ? "status-passed" : "status-failed"}`}>
      <span className="status-dot" />
      <span className="status-text">{passed ? "Accepted" : "Rejected"}</span>
    </span>
  );
}

export function formatTs(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(asUtcTimestamp(iso));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

export function formatRel(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(asUtcTimestamp(iso));
  if (Number.isNaN(d.getTime())) return iso;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function formatCost(cost: number): string {
  if (cost === 0) return "$0.00";
  if (cost >= 1) return `$${cost.toFixed(2)}`;
  if (cost >= 0.01) return `$${cost.toFixed(3)}`;
  return `$${cost.toFixed(4)}`;
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function formatDuration(startedAt: string | null | undefined, finishedAt: string | null | undefined): string {
  if (!startedAt) return "—";
  const start = new Date(asUtcTimestamp(startedAt)).getTime();
  if (Number.isNaN(start)) return "—";
  const end = finishedAt ? new Date(asUtcTimestamp(finishedAt)).getTime() : Date.now();
  const diffSec = Math.max(0, Math.round((end - start) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${secs}s`;
}
