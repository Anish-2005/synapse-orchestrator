"use client";

import { useSearchParams } from "next/navigation";

import { PageHeading } from "@/components/PageHeading";
import { StatusBadge, formatCost, formatTokens } from "@/components/StatusBadge";
import { UsageActivity } from "@/components/UsageActivity";
import { IconChart } from "@/components/icons";
import type { UsageSummaryOut } from "@/lib/types";
import { pushViewUrl, useInPlaceRequest } from "@/lib/useInPlaceRequest";
import { USAGE_PERIODS, usagePath, usagePeriod } from "@/lib/view-queries";
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

export function UsageDashboard({ initialUsage }: { initialUsage: UsageSummaryOut }) {
  const params = useSearchParams();
  const period = usagePeriod(params.get("days"));
  const { data: usage, pending, error, refresh } = useInPlaceRequest(usagePath(period), usagePath(initialUsage.days), initialUsage);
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
      <PageHeading title="Usage" icon={<IconChart width={19} height={19} />} actions={
        <nav className="usage-period" aria-label="Usage period">
          {USAGE_PERIODS.map((days) => (
            <button key={days} type="button" aria-pressed={period === days}
              onClick={() => pushViewUrl(days === 30 ? "/usage" : "/usage?days=" + days)}>{days} days</button>
          ))}
        </nav>
      }>
        <p className="page-desc usage-date-range">
          <time dateTime={daily[0].date}>{daily[0].label}</time> – <time dateTime={daily[daily.length - 1].date}>{daily[daily.length - 1].label}</time>
          <span>UTC</span>
          {pending && <span role="status">Updating…</span>}
        </p>
      </PageHeading>

      {error && (
        <div className="error toolbar" role="alert">
          <span>Couldn’t load this period. Showing {days} days.</span>
          <button type="button" className="btn small" onClick={refresh}>Try again</button>
        </div>
      )}
      <div className="usage-overview" aria-busy={pending}>
        <UsageActivity daily={daily} hasRuns={runs > 0} />
        <section className="usage-ledger" aria-labelledby="ledger-title">
          <header>
            <h2 id="ledger-title">Summary</h2>
          </header>
          <dl>
            <div className="ledger-primary">
              <dt>Estimated spend</dt><dd>{formatCost(cost)}</dd><span>{runs ? formatCost(cost / runs) + " per run · USD" : "USD"}</span>
              <svg className="ledger-routing" width="110" height="106" viewBox="0 0 110 106" fill="none" aria-hidden="true">
                <path d="M108 18H81a16 16 0 0 0-16 16v30a18 18 0 0 1-18 18H23M108 39H88a10 10 0 0 0-10 10v16a28 28 0 0 1-28 28H38M108 60H98a8 8 0 0 0-8 8 34 34 0 0 1-34 34" stroke="currentColor" strokeWidth="1" />
                <circle cx="23" cy="82" r="2.5" fill="currentColor" />
                <circle cx="38" cy="93" r="2.5" stroke="currentColor" />
                <circle cx="78" cy="53" r="2.5" fill="currentColor" />
              </svg>
            </div>
            <div><dt>Total runs</dt><dd>{integer(runs)}</dd></div>
            <div><dt>Acceptance rate</dt><dd>{runs ? Math.round(accepted / runs * 100) + "%" : "—"}</dd><span>{runs ? integer(accepted) + " of " + integer(runs) + " accepted" : "No runs to review"}</span></div>
            <div><dt>Tokens used</dt><dd>{formatTokens(tokens)}</dd><span>{formatTokens(usage.tokens_in)} in · {formatTokens(usage.tokens_out)} out</span></div>
          </dl>
        </section>
      </div>

      <div className="usage-breakdown" aria-busy={pending}>
        <section className="usage-section">
          <header><h2>Model usage</h2></header>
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
          <header><h2>Run outcomes</h2></header>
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
