import Link from "next/link";

import type { UsageSummaryOut } from "@/lib/types";
import { EmptyState } from "./EmptyState";
import { IconActivity, IconArrowRight } from "./icons";

const DAYS = 14;
const CHART_WIDTH = 280;
const CHART_HEIGHT = 44;
const COLUMN_WIDTH = CHART_WIDTH / DAYS;

export function RunActivitySummary({ usage }: { usage: UsageSummaryOut }) {
  const daily = new Map(usage.per_day.map((day) => [day.date, day.runs]));
  const now = new Date();
  const recent = Array.from({ length: DAYS }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() - DAYS + 1 + index);
    return daily.get(date.toISOString().slice(0, 10)) ?? 0;
  });
  const counts = new Map(usage.per_status.map(({ status, runs }) => [status, runs]));
  const values = [
    ["Running", counts.get("running") ?? 0],
    ["Queued", counts.get("queued") ?? 0],
    ["Accepted", usage.runs_passed],
  ] as const;
  const peak = Math.max(...recent);
  const recentTotal = recent.reduce((total, count) => total + count, 0);

  return (
    <section className="run-strip" aria-labelledby="run-activity-summary">
      <header>
        <h2 id="run-activity-summary">Workspace activity</h2>
        <Link href="/usage" className="link">View usage <IconArrowRight width={13} height={13} /></Link>
      </header>
      {usage.total_runs > 0 ? (
        <>
          <div className="run-signal">
            <p><strong>{usage.total_runs.toLocaleString("en")}</strong> <span>{usage.total_runs === 1 ? "run" : "runs"} in the last 30 days</span></p>
            {peak > 0 ? (
              <>
                <svg className="run-sparkline" viewBox={"0 0 " + CHART_WIDTH + " " + CHART_HEIGHT} preserveAspectRatio="none"
                  role="img" aria-label={"Daily run volume over the last 14 days, " + recentTotal + " runs"}>
                  <line x1="0" x2={CHART_WIDTH} y1={CHART_HEIGHT - 1} y2={CHART_HEIGHT - 1} />
                  {recent.map((count, index) => {
                    const height = count / peak * (CHART_HEIGHT - 4);
                    return count > 0 && <rect key={index} x={index * COLUMN_WIDTH + 4} y={CHART_HEIGHT - 1 - height}
                      width={COLUMN_WIDTH - 8} height={height} rx="1.5" />;
                  })}
                </svg>
                <span className="run-signal-caption">Daily runs · last 14 days</span>
              </>
            ) : <span className="run-signal-caption">No activity in the last 14 days.</span>}
          </div>
          <dl>
            {values.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value.toLocaleString("en")}</dd></div>
            ))}
          </dl>
        </>
      ) : <EmptyState layout="inline" icon={<IconActivity />} title="No recent runs" description="This workspace has no runs in the last 30 days." />}
    </section>
  );
}
