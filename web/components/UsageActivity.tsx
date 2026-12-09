"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { EmptyState } from "./EmptyState";
import { formatCost, formatTokens } from "./StatusBadge";
import { IconActivity, IconArrowRight, IconCoins, IconCpu } from "./icons";

export interface UsageDay {
  date: string;
  label: string;
  runs: number;
  tokens: number;
  cost: number;
}

function formatChartCost(cost: number) {
  return cost > 0 && cost < .0001 ? "$" + cost.toFixed(7).replace(/0+$/, "") : formatCost(cost);
}

const metrics = [
  { key: "runs", label: "Runs", format: (n: number) => n.toLocaleString("en"), icon: IconActivity,
    empty: "No runs in this period", description: "Choose a wider date range or start a run to record activity." },
  { key: "tokens", label: "Tokens", format: formatTokens, icon: IconCpu,
    empty: "No tokens recorded", description: "Token counts appear when a model reports usage for a run." },
  { key: "cost", label: "Spend", format: formatChartCost, icon: IconCoins,
    empty: "No spend recorded", description: "This period has no recorded model charges." },
] as const;

const PLOT_WIDTH = 720;
const PLOT_HEIGHT = 180;
const PLOT_TICKS = [4, 3, 2, 1, 0];

function axisStep(peak: number, money: boolean) {
  if (!peak) return money ? 0.01 : 1;
  const raw = peak / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((multiple) => multiple >= raw / magnitude) ?? 10) * magnitude;
  return money ? step : Math.max(1, Math.ceil(step));
}

export function UsageActivity({ daily, hasRuns, pending }: { daily: UsageDay[]; hasRuns: boolean; pending: boolean }) {
  const [metricKey, setMetric] = useState<(typeof metrics)[number]["key"]>("runs");
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const metric = metrics.find(({ key }) => key === metricKey) ?? metrics[0];
  const emptyMetric = hasRuns ? metric : metrics[0];
  const latest = daily.map((day) => day[metricKey] > 0).lastIndexOf(true);
  const selectedIndex = daily.findIndex(({ date }) => date === selected);
  const hoveredIndex = daily.findIndex(({ date }) => date === hovered);
  const current = selectedIndex >= 0 ? selectedIndex : latest >= 0 ? latest : daily.length - 1;
  const inspectedIndex = hoveredIndex >= 0 ? hoveredIndex : current;
  const inspected = daily[inspectedIndex];
  const peak = Math.max(...daily.map((day) => day[metricKey]));
  const step = axisStep(peak, metricKey === "cost");
  const column = PLOT_WIDTH / daily.length;
  const barWidth = Math.min(29, column * .7);
  const center = (index: number) => column * (index + .5);
  const ticks = PLOT_TICKS.map((tick) => ({ value: tick * step, y: (4 - tick) / 4 * (PLOT_HEIGHT - 1) }));

  function inspectWithKeyboard(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const targets: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: daily.length - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = Math.min(daily.length - 1, Math.max(0, targets[event.key]));
    setSelected(daily[next].date);
    barRefs.current[next]?.focus();
  }

  return (
    <section className="activity-panel" data-metric={metricKey} aria-labelledby="activity-title" aria-busy={pending}>
      <header className="activity-head">
        <h2 id="activity-title">Daily activity</h2>
        {hasRuns && <div className="segment" role="group" aria-label="Chart metric">
          {metrics.map(({ key, label }) => (
            <button type="button" key={key} aria-pressed={metricKey === key} onClick={() => {
              setMetric(key);
              setSelected(null);
              setHovered(null);
            }}>{label}</button>
          ))}
        </div>}
      </header>

      {peak > 0 ? <div className="activity-display">
        <div className="activity-readout">
          <span><time dateTime={inspected.date}>{inspected.label}</time> · UTC</span>
          <strong><span className="activity-swatch" aria-hidden="true" />{metric.format(inspected[metricKey])}</strong>
          <span className="activity-unit">{metric.label === "Spend" ? "Estimated spend" : metric.label}</span>
        </div>
        <div className="activity-grid">
          <div className="activity-axis" aria-hidden="true">
            {ticks.map(({ value }) => <span key={value}>{metric.format(value)}</span>)}
          </div>
          <div className="activity-plot" style={{ gridTemplateColumns: "repeat(" + daily.length + ", minmax(0, 1fr))" }}
            role="group" aria-label={"Daily " + metric.label.toLowerCase() + " chart"} onPointerLeave={() => setHovered(null)}>
            <svg className="activity-svg" viewBox={"0 0 " + PLOT_WIDTH + " " + PLOT_HEIGHT} preserveAspectRatio="none" aria-hidden="true">
              {ticks.map(({ y }) => <path key={y} className="activity-gridline" d={"M0 " + y + "H" + PLOT_WIDTH} />)}
              <path className="activity-guide" d={"M" + center(inspectedIndex) + " 0V" + PLOT_HEIGHT} />
              {daily.map((day, index) => {
                const height = day[metricKey] / (step * 4) * (PLOT_HEIGHT - 1);
                return height > 0 && (
                  <rect key={day.date} className="activity-bar" data-inspected={index === inspectedIndex}
                    x={center(index) - barWidth / 2} y={PLOT_HEIGHT - 1 - height} width={barWidth} height={height} rx={Math.min(2, barWidth / 4)} />
                );
              })}
            </svg>
            {daily.map((day, index) => {
              const value = day[metricKey];
              return (
                <button key={day.date} type="button" className="activity-day"
                  ref={(node) => { barRefs.current[index] = node; }}
                  tabIndex={index === current ? 0 : -1}
                  aria-pressed={index === current}
                  aria-label={day.label + ", " + metric.format(value) + " " + metric.label.toLowerCase()}
                  onFocus={() => { setSelected(day.date); setHovered(null); }}
                  onPointerEnter={() => setHovered(day.date)}
                  onClick={() => setSelected(day.date)}
                  onKeyDown={(event) => inspectWithKeyboard(event, index)} />
              );
            })}
          </div>
          <div className="activity-dates" aria-hidden="true">
            <span>{daily[0].label}</span><span>{daily[Math.floor(daily.length / 2)].label}</span><span>{daily.at(-1)?.label}</span>
          </div>
        </div>
      </div> : (
        <EmptyState icon={<emptyMetric.icon />} title={emptyMetric.empty} description={emptyMetric.description}>
          {!hasRuns && <Link href="/runs#task-input" className="btn small">Go to new run <IconArrowRight width={14} height={14} /></Link>}
        </EmptyState>
      )}

      <details className="activity-data" hidden={!hasRuns}>
        <summary>View daily data</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable daily usage data">
          <table className="table" aria-label="Daily run counts and usage">
            <thead><tr><th>Date (UTC)</th><th className="numeric">Runs</th><th className="numeric">Tokens</th><th className="numeric">Cost</th></tr></thead>
            <tbody>{hasRuns && [...daily].reverse().map((day) => (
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
