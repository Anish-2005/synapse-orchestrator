import { formatCost, formatTokens } from "@/components/StatusBadge";
import { IconActivity, IconCheckCircle, IconCoins, IconCpu, IconLayers, IconSparkles, IconXCircle } from "@/components/icons";
import { fetchUsage } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const u = await fetchUsage(30);
  const maxRuns = Math.max(1, ...u.per_day.map((d) => d.runs));
  const passRate = u.total_runs > 0 ? Math.round((u.runs_passed / u.total_runs) * 100) : 100;
  const avgCostPerRun = u.total_runs > 0 ? u.total_cost / u.total_runs : 0;
  const avgTokensPerRun = u.total_runs > 0 ? Math.round(u.total_tokens / u.total_runs) : 0;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">Observability & Billing</div>
          <h1>Usage & Analytics</h1>
          <p className="sub">
            Telemetry, token consumption, and compute cost aggregation across your organization for the last {u.days} days.
          </p>
        </div>
      </header>

      {/* Primary KPI Grid */}
      <section className="stat-grid">
        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">Total Orchestrations</span>
            <span className="stat-icon">
              <IconLayers width={15} height={15} />
            </span>
          </div>
          <span className="stat-value">{u.total_runs}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            last {u.days} days
          </span>
        </div>

        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">Critic Pass Rate</span>
            <span className="stat-icon" style={{ color: "var(--green)" }}>
              <IconCheckCircle width={15} height={15} />
            </span>
          </div>
          <span className="stat-value ok">
            {passRate}%
            <span className="muted" style={{ fontSize: "13px", fontWeight: 400, marginLeft: "6px" }}>
              ({u.runs_passed}/{u.total_runs})
            </span>
          </span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            verified outputs
          </span>
        </div>

        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">Total Tokens</span>
            <span className="stat-icon" style={{ color: "var(--cyan)" }}>
              <IconCpu width={15} height={15} />
            </span>
          </div>
          <span className="stat-value accent">{formatTokens(u.total_tokens)}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            ~{formatTokens(avgTokensPerRun)} / run
          </span>
        </div>

        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">Estimated Spend</span>
            <span className="stat-icon" style={{ color: "var(--violet)" }}>
              <IconCoins width={15} height={15} />
            </span>
          </div>
          <span className="stat-value accent">{formatCost(u.total_cost)}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            ~{formatCost(avgCostPerRun)} / run
          </span>
        </div>
      </section>

      {/* Daily Volume Bar Chart */}
      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconActivity width={15} height={15} />
              </span>
              Execution Activity
            </div>
            <div className="card-desc">Daily run volume and resource utilization over the past {u.days} days</div>
          </div>
        </div>

        {u.per_day.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconXCircle width={18} height={18} />
            </span>
            No run activity recorded in the last {u.days} days.
          </div>
        ) : (
          <div className="bars" style={{ height: "180px", paddingTop: "20px" }}>
            {u.per_day.map((d) => {
              const heightPct = Math.max(6, Math.round((d.runs / maxRuns) * 100));
              return (
                <div key={d.date} className="bar-col">
                  <div className="bar-tip">
                    <strong>{d.date}</strong>
                    <br />
                    {d.runs} run{d.runs === 1 ? "" : "s"} · {formatTokens(d.tokens)} tokens · {formatCost(d.cost)}
                  </div>
                  <div
                    className="bar"
                    style={{
                      height: `${heightPct}%`,
                      background: d.runs > 0 ? "var(--grad)" : "var(--surface-3)",
                      borderRadius: "4px 4px 0 0",
                    }}
                  />
                  <span className="bar-label">{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Model Breakdown & Status Breakdown */}
      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <div>
              <div className="card-title">
                <span className="card-title-icon">
                  <IconCpu width={15} height={15} />
                </span>
                Model Spend & Distribution
              </div>
              <div className="card-desc">Token consumption partitioned by foundation model</div>
            </div>
          </div>

          {u.per_model.length === 0 ? (
            <div className="empty" style={{ padding: "2rem" }}>
              No model usage data recorded.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Runs</th>
                    <th>Share</th>
                    <th>Tokens</th>
                    <th>Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {u.per_model.map((m) => {
                    const costShare = u.total_cost > 0 ? Math.round((m.cost / u.total_cost) * 100) : 0;
                    return (
                      <tr key={m.model}>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {m.model}
                        </td>
                        <td>{m.runs}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                width: 50,
                                height: 4,
                                background: "var(--surface-3)",
                                borderRadius: 2,
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${costShare}%`,
                                  height: "100%",
                                  background: "var(--grad)",
                                }}
                              />
                            </div>
                            <span className="mono muted" style={{ fontSize: "11px" }}>
                              {costShare}%
                            </span>
                          </div>
                        </td>
                        <td className="mono">{formatTokens(m.tokens_in + m.tokens_out)}</td>
                        <td className="mono">{formatCost(m.cost)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <div className="card-title">
                <span className="card-title-icon">
                  <IconLayers width={15} height={15} />
                </span>
                Outcome Distribution
              </div>
              <div className="card-desc">Execution status breakdown</div>
            </div>
          </div>

          {u.per_status.length === 0 ? (
            <div className="empty" style={{ padding: "2rem" }}>
              No status records.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Count</th>
                    <th>Distribution</th>
                  </tr>
                </thead>
                <tbody>
                  {u.per_status.map((s) => {
                    const pct = u.total_runs > 0 ? Math.round((s.runs / u.total_runs) * 100) : 0;
                    return (
                      <tr key={s.status}>
                        <td>
                          <span className={`badge status-${s.status}`}>{s.status.toUpperCase()}</span>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {s.runs}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                width: 80,
                                height: 6,
                                background: "var(--surface-3)",
                                borderRadius: 3,
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: "100%",
                                  background:
                                    s.status === "completed"
                                      ? "var(--green)"
                                      : s.status === "failed"
                                      ? "var(--red)"
                                      : "var(--amber)",
                                }}
                              />
                            </div>
                            <span className="mono muted" style={{ fontSize: "11px" }}>
                              {pct}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
