"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { formatCost, formatTokens } from "./StatusBadge";
import { IconArrowRight } from "./icons";

export interface UsageDay {
  date: string;
  label: string;
  runs: number;
  tokens: number;
  cost: number;
}

const metrics = [
  { key: "runs", label: "Runs", format: (n: number) => n.toLocaleString("en") },
  { key: "tokens", label: "Tokens", format: formatTokens },
  { key: "cost", label: "Spend", format: formatCost },
] as const;

function axisStep(peak: number, money: boolean) {
  if (!peak) return money ? 0.01 : 1;
  const raw = peak / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((multiple) => multiple >= raw / magnitude) ?? 10) * magnitude;
  return money ? step : Math.max(1, Math.ceil(step));
}

export function UsageActivity({ daily, hasRuns }: { daily: UsageDay[]; hasRuns: boolean }) {
  const [metricKey, setMetric] = useState<(typeof metrics)[number]["key"]>("runs");
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const metric = metrics.find(({ key }) => key === metricKey) ?? metrics[0];
  const latest = daily.map((day) => day[metricKey] > 0).lastIndexOf(true);
  const current = selected ?? (latest >= 0 ? latest : daily.length - 1);
  const inspected = daily[hovered ?? current];
  const peak = Math.max(...daily.map((day) => day[metricKey]));
  const step = axisStep(peak, metricKey === "cost");

  function inspectWithKeyboard(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const targets: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: daily.length - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = Math.min(daily.length - 1, Math.max(0, targets[event.key]));
    setSelected(next);
    barRefs.current[next]?.focus();
  }

  return (
    <section className="activity-panel" aria-labelledby="activity-title">
      <header className="activity-head">
        <h2 id="activity-title">Run activity</h2>
        <div className="activity-switch" role="group" aria-label="Chart metric">
          {metrics.map(({ key, label }) => (
            <button type="button" key={key} aria-pressed={metricKey === key} onClick={() => {
              setMetric(key);
              setSelected(null);
              setHovered(null);
            }}>{label}</button>
          ))}
        </div>
      </header>

      <div className="activity-display">
        <div className="activity-readout">
          <span className="technical-label"><time dateTime={inspected.date}>{inspected.label}</time> · UTC</span>
          <strong>{metric.format(inspected[metricKey])}</strong>
          <span className="activity-unit">{metric.label === "Spend" ? "Estimated spend" : metric.label}</span>
        </div>
        <div className="activity-grid">
          <div className="activity-axis" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{metric.format(step * tick)}</span>)}
          </div>
          <div className="activity-plot" style={{ gridTemplateColumns: "repeat(" + daily.length + ", minmax(0, 1fr))" }}
            role="group" aria-label={"Daily " + metric.label.toLowerCase() + " chart"} onPointerLeave={() => setHovered(null)}>
            {daily.map((day, index) => {
              const value = day[metricKey];
              return (
                <button key={day.date} type="button" className="activity-day"
                  ref={(node) => { barRefs.current[index] = node; }}
                  tabIndex={index === current ? 0 : -1}
                  aria-pressed={index === current}
                  aria-label={day.label + ", " + metric.format(value) + " " + metric.label.toLowerCase()}
                  onFocus={() => { setSelected(index); setHovered(null); }}
                  onPointerEnter={() => setHovered(index)}
                  onClick={() => setSelected(index)}
                  onKeyDown={(event) => inspectWithKeyboard(event, index)}>
                  <span aria-hidden="true" className="activity-bar" data-zero={value === 0} style={{ height: (value / (step * 4) * 100) + "%" }} />
                </button>
              );
            })}
            {!hasRuns && (
              <div className="activity-empty">
                <span className="activity-empty-marker" aria-hidden="true" />
                <div><strong>No runs in this period</strong><Link href="/runs#task-input">Start a run <IconArrowRight width={14} height={14} /></Link></div>
              </div>
            )}
          </div>
          <div className="activity-dates" aria-hidden="true">
            <span>{daily[0].label}</span><span>{daily[Math.floor(daily.length / 2)].label}</span><span>{daily.at(-1)?.label}</span>
          </div>
        </div>
      </div>

      <details className="activity-data">
        <summary>View daily data</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable daily usage data">
          <table className="table" aria-label="Daily run counts and usage">
            <thead><tr><th>Date (UTC)</th><th className="numeric">Runs</th><th className="numeric">Tokens</th><th className="numeric">Cost</th></tr></thead>
            <tbody>{[...daily].reverse().map((day) => (
              <tr key={day.date}>
                <th scope="row"><time dateTime={day.date}>{day.label}</time></th>
                <td className="mono numeric">{day.runs.toLocaleString("en")}</td>
                <td className="mono numeric">{day.tokens.toLocaleString("en")}</td>
                <td className="mono numeric">{formatCost(day.cost)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
