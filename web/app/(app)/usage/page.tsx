import { EmptyState } from "@/components/EmptyState";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge, formatCost, formatTokens } from "@/components/StatusBadge";
import { IconActivity, IconBolt, IconChart, IconCheckCircle, IconCoins, IconCpu } from "@/components/icons";
import { fetchUsage } from "@/lib/server";

export const metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

function Share({ percent }: { percent: number }) {
  return (
    <span className="metric-share">
      <span className="share-track" aria-hidden="true">
        <span className="share-fill" style={{ width: percent + "%" }} />
      </span>
      <span className="mono">{percent}%</span>
    </span>
  );
}

export default async function UsagePage() {
  const usage = await fetchUsage(30);
  const { days, total_runs: runs, total_tokens: tokens, total_cost: cost, runs_passed: accepted } = usage;
  const byDate = new Map(usage.per_day.map((day) => [day.date, day]));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const first = new Date(today);
  first.setUTCDate(first.getUTCDate() - days);
  const slots = days + Number(byDate.has(first.toISOString().slice(0, 10)));
  const daily = Array.from({ length: slots }, (_, index) => {
    const day = new Date(today);
    day.setUTCDate(day.getUTCDate() - slots + 1 + index);
    const date = day.toISOString().slice(0, 10);
    return { label: shortDate.format(day), ...(byDate.get(date) ?? { date, runs: 0, tokens: 0, cost: 0 }) };
  });
  const tickInterval = Math.max(1, Math.ceil(Math.max(0, ...daily.map((day) => day.runs)) / 4));
  const chartMax = tickInterval * 4;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Usage</h1>
          <p className="page-desc">Track run volume, model usage, and estimated spend across your workspace.</p>
        </div>
        <span className="period-label"><IconChart width={15} height={15} /> Last {days} days</span>
      </header>

      <section className="stat-grid" aria-label="Usage overview">
        <MetricCard label="Total runs" value={runs} detail="Across this workspace" icon={<IconBolt />} />
        <MetricCard label="Acceptance rate" value={runs ? Math.round(accepted / runs * 100) + "%" : "—"} detail={accepted + " of " + runs + (runs === 1 ? " run accepted" : " runs accepted")} icon={<IconCheckCircle />} />
        <MetricCard label="Tokens used" value={formatTokens(tokens)} detail={formatTokens(usage.tokens_in) + " input · " + formatTokens(usage.tokens_out) + " output"} icon={<IconCpu />} />
        <MetricCard label="Estimated spend" value={formatCost(cost)} detail={runs ? formatCost(cost / runs) + " per run on average" : "No spending recorded"} icon={<IconCoins />} />
      </section>

      <section className="card">
        <header className="card-head">
          <div><h2 className="card-title">Run activity</h2><p className="card-desc">Daily volume over the last {days} days · UTC</p></div>
          <span className="chart-legend">Runs</span>
        </header>
        {runs === 0 ? (
          <EmptyState icon={<IconActivity />} title="No activity yet" description="Daily activity appears after your workspace starts a run." />
        ) : (
          <>
            <figure className="usage-chart" aria-label={"Daily run counts from " + daily[0].label + " to " + daily[daily.length - 1].label}>
              <div className="chart-axis" aria-hidden="true">
                {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{tick * tickInterval}</span>)}
              </div>
              <div className="chart-plot" style={{ gridTemplateColumns: "repeat(" + daily.length + ", minmax(0, 1fr))" }} aria-hidden="true">
                {daily.map((day) => (
                  <span key={day.date} className="chart-bar" data-empty={day.runs === 0} style={{ height: (day.runs / chartMax * 100) + "%" }} title={day.label + " · " + day.runs + " runs"} />
                ))}
              </div>
              <figcaption className="chart-dates"><span>{daily[0].label}</span><span>{daily[Math.floor(daily.length / 2)].label}</span><span>{daily[daily.length - 1].label}</span></figcaption>
            </figure>
            <details className="chart-data">
              <summary>View daily data</summary>
              <div className="table-wrap">
                <table className="table" aria-label="Daily run counts and usage">
                  <thead><tr><th>Date (UTC)</th><th>Runs</th><th>Tokens</th><th>Cost</th></tr></thead>
                  <tbody>{[...daily].reverse().map((day) => (
                    <tr key={day.date}><th scope="row"><time dateTime={day.date}>{day.label}</time></th><td className="mono">{day.runs}</td><td className="mono">{formatTokens(day.tokens)}</td><td className="mono">{formatCost(day.cost)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </section>

      <div className="two-col">
        <section className="card">
          <header className="card-head"><div><h2 className="card-title">Model usage</h2><p className="card-desc">Volume and spend by model</p></div></header>
          {usage.per_model.length === 0 ? (
            <EmptyState icon={<IconCpu />} title="No model usage" description="Models will appear here as runs use them." />
          ) : (
            <div className="table-wrap">
              <table className="table" aria-label="Usage by model">
                <thead><tr><th>Model</th><th>Runs</th><th>Tokens</th><th>Cost</th><th>Cost share</th></tr></thead>
                <tbody>{usage.per_model.map((model) => (
                  <tr key={model.model}><th scope="row">{model.model}</th><td className="mono">{model.runs}</td><td className="mono">{formatTokens(model.tokens_in + model.tokens_out)}</td><td className="mono">{formatCost(model.cost)}</td><td><Share percent={cost ? Math.round(model.cost / cost * 100) : 0} /></td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <header className="card-head"><div><h2 className="card-title">Run outcomes</h2><p className="card-desc">Share of runs by status</p></div></header>
          {usage.per_status.length === 0 ? (
            <EmptyState icon={<IconCheckCircle />} title="No run outcomes" description="Run statuses will appear here once you start a run." />
          ) : (
            <div className="table-wrap">
              <table className="table" aria-label="Runs by status">
                <thead><tr><th>Status</th><th>Runs</th><th>Share</th></tr></thead>
                <tbody>{usage.per_status.map((entry) => (
                  <tr key={entry.status}><th scope="row"><StatusBadge status={entry.status} /></th><td className="mono">{entry.runs}</td><td><Share percent={runs ? Math.round(entry.runs / runs * 100) : 0} /></td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
