import Link from "next/link";

import type { UsageSummaryOut } from "@/lib/types";
import { IconArrowRight } from "./icons";

const WINDOW = 14;
const WIDTH = 320;
const HEIGHT = 70;

export function RunActivitySummary({ usage }: { usage: UsageSummaryOut }) {
  const daily = new Map(usage.per_day.map((day) => [day.date, day.runs]));
  const now = new Date();
  const recent = Array.from({ length: WINDOW }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() - WINDOW + 1 + index);
    return daily.get(date.toISOString().slice(0, 10)) ?? 0;
  });
  const counts = new Map(usage.per_status.map(({ status, runs }) => [status, runs]));
  const values = [
    ["Running", counts.get("running") ?? 0],
    ["Queued", counts.get("queued") ?? 0],
    ["Accepted", usage.runs_passed],
  ] as const;
  const max = Math.max(1, ...recent);
  const points = recent.map((count, index) => [
    3 + index * (WIDTH - 6) / (WINDOW - 1),
    HEIGHT - 5 - count / max * (HEIGHT - 11),
  ]);
  const line = points.map(([x, y], index) => (index === 0 ? "M" : "L") + x + " " + y).join(" ");
  const [endX, endY] = points[points.length - 1];
  const recentTotal = recent.reduce((total, count) => total + count, 0);

  return (
    <section className="run-strip" aria-labelledby="run-activity-summary">
      <header><h2 id="run-activity-summary">Workspace activity</h2><Link href="/usage" aria-label="Open usage"><IconArrowRight width={16} height={16} /></Link></header>
      <div className="run-signal">
        <p><strong>{usage.total_runs.toLocaleString("en")}</strong> <span>runs in the last 30 days</span></p>
        <svg className="run-sparkline" viewBox={"0 0 " + WIDTH + " " + HEIGHT} preserveAspectRatio="none"
          role="img" aria-label={"Daily run volume over the last 14 days, " + recentTotal + " runs"}>
          <path className="spark-guides" d="M0 18h320M0 43h320M0 65h320" />
          {recentTotal > 0 && <path className="spark-fill" d={line + " L" + endX + " 65 H3 Z"} />}
          <path className="spark-line" d={line} />
          <circle className="spark-end" cx={endX} cy={endY} r="2.6" />
        </svg>
        <span className="run-signal-caption">Daily runs · last 14 days</span>
      </div>
      <dl>
        {values.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value.toLocaleString("en")}</dd></div>
        ))}
      </dl>
    </section>
  );
}
