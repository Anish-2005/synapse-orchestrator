"use client";

import { useSearchParams } from "next/navigation";

import { EmptyState } from "@/components/EmptyState";
import { IconCheckCircle, IconCpu } from "@/components/icons";
import { PageHeading } from "@/components/PageHeading";
import { StatusBadge, formatCost, formatTokens } from "@/components/StatusBadge";
import { UsageActivity } from "@/components/UsageActivity";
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
      <PageHeading title="Usage" actions={
        <div className="segment usage-period" role="group" aria-label="Usage period">
          {USAGE_PERIODS.map((days) => (
            <button key={days} type="button" aria-pressed={period === days}
              onClick={() => pushViewUrl(days === 30 ? "/usage" : "/usage?days=" + days)}>{days} days</button>
          ))}
        </div>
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
      <dl className="usage-summary" aria-label="Usage summary" aria-busy={pending}>
        <div>
          <dt>Total runs</dt>
          <dd>{integer(runs)}</dd>
        </div>
        <div>
          <dt>Acceptance rate</dt>
          <dd>
            {runs ? Math.round(accepted / runs * 100) + "%" : "—"}
            {runs > 0 && <small>{integer(accepted)} of {integer(runs)} accepted</small>}
          </dd>
        </div>
        <div>
          <dt>Tokens used</dt>
          <dd>
            {formatTokens(tokens)}
            {tokens > 0 && <small>{formatTokens(usage.tokens_in)} in · {formatTokens(usage.tokens_out)} out</small>}
          </dd>
        </div>
        <div>
          <dt>Estimated spend</dt>
          <dd>
            {formatCost(cost)}
            <small>{cost > 0 && runs > 0 ? formatCost(cost / runs) + " per run · USD" : "USD"}</small>
          </dd>
        </div>
      </dl>

      <UsageActivity daily={daily} hasRuns={runs > 0} pending={pending} />

      <div className="usage-breakdown" aria-busy={pending}>
        <section className="usage-section">
          <header><h2>Model usage</h2></header>
          {usage.per_model.length === 0 ? (
            <div className="usage-section-empty">
              <EmptyState layout="inline" icon={<IconCpu />} title="No model usage recorded"
                description="Model totals appear when a run records which model it used." />
            </div>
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
            <div className="usage-section-empty">
              <EmptyState layout="inline" icon={<IconCheckCircle />} title="No outcomes recorded"
                description="Check again after runs update their status." />
            </div>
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
