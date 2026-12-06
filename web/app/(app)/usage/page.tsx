import Link from "next/link";

import { StatusBadge, formatCost, formatTokens } from "@/components/StatusBadge";
import { UsageActivity } from "@/components/UsageActivity";
import { IconClock } from "@/components/icons";
import { fetchUsage } from "@/lib/server";

export const metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

const periods = [7, 30, 90];
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function UsagePage({ searchParams }: { searchParams?: Promise<{ days?: string }> }) {
  const params = await searchParams;
  const requested = Number(params?.days);
  const usage = await fetchUsage(periods.includes(requested) ? requested : 30);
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
  const integer = (value: number) => value.toLocaleString("en");

  return (
    <div className="page usage-page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Usage</h1>
          <p className="page-desc">Review workflow volume, token consumption, and estimated model spend.</p>
        </div>
        <nav className="usage-period" aria-label="Usage period">
          <IconClock width={16} height={16} />
          {periods.map((period) => (
            <Link key={period} href={period === 30 ? "/usage" : "/usage?days=" + period} aria-current={days === period ? "page" : undefined}>{period} days</Link>
          ))}
        </nav>
      </header>

      <div className="usage-overview">
        <UsageActivity key={days} daily={daily} hasRuns={runs > 0} />
        <section className="usage-ledger" aria-labelledby="ledger-title">
          <header>
            <h2 className="technical-label" id="ledger-title">Usage totals</h2>
            <span className="technical-label">Last {days} days</span>
          </header>
          <dl>
            <div className="ledger-primary"><dt>Estimated spend</dt><dd>{formatCost(cost)}</dd><span>{runs ? formatCost(cost / runs) + " per run · USD" : "USD"}</span></div>
            <div><dt>Total runs</dt><dd>{integer(runs)}</dd></div>
            <div><dt>Acceptance rate</dt><dd>{runs ? Math.round(accepted / runs * 100) + "%" : "—"}</dd><span>{runs ? integer(accepted) + " of " + integer(runs) + " accepted" : "No runs to review"}</span></div>
            <div><dt>Tokens used</dt><dd>{formatTokens(tokens)}</dd><span>{formatTokens(usage.tokens_in)} in · {formatTokens(usage.tokens_out)} out</span></div>
          </dl>
        </section>
      </div>

      <div className="usage-breakdown">
        <section className="usage-section">
          <header><h2>Model usage</h2><span className="technical-label">{usage.per_model.length} {usage.per_model.length === 1 ? "model" : "models"}</span></header>
          {usage.per_model.length === 0 ? (
            <p className="usage-section-empty">Model totals will appear once a run is recorded.</p>
          ) : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable model usage">
              <table className="table" aria-label="Usage by model">
                <thead><tr><th>Model</th><th className="numeric">Runs</th><th className="numeric">Tokens</th><th className="numeric">Cost</th></tr></thead>
                <tbody>{[...usage.per_model].sort((a, b) => b.cost - a.cost || b.runs - a.runs).map((model) => (
                  <tr key={model.model}>
                    <th scope="row">{model.model}</th><td className="mono numeric">{integer(model.runs)}</td>
                    <td className="mono numeric">{formatTokens(model.tokens_in + model.tokens_out)}</td><td className="mono numeric">{formatCost(model.cost)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>

        <section className="usage-section">
          <header><h2>Run outcomes</h2><span className="technical-label">{integer(runs)} {runs === 1 ? "run" : "runs"}</span></header>
          {usage.per_status.length === 0 ? (
            <p className="usage-section-empty">Run statuses will appear here as work progresses.</p>
          ) : (
            <ul className="outcome-list">
              {[...usage.per_status].sort((a, b) => b.runs - a.runs).map((entry) => {
                const share = runs ? entry.runs / runs * 100 : 0;
                return (
                  <li key={entry.status}>
                    <StatusBadge status={entry.status} />
                    <span className="outcome-track" aria-hidden="true"><span style={{ width: share + "%" }} /></span>
                    <span className="mono">{integer(entry.runs)} <span className="muted">({Math.round(share)}%)</span></span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
