import { formatCost, formatTokens } from "@/components/StatusBadge";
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
          <h1 className="page-title">Usage</h1>
          <p className="page-desc">
            Resource consumption and spend over the last {u.days} days.
          </p>
        </div>
      </header>

      {/* Primary KPI Grid */}
      <section className="stat-grid">
        <div className="card stat">
          <span className="stat-label">Runs</span>
          <span className="stat-value">{u.total_runs}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            last {u.days} days
          </span>
        </div>

        <div className="card stat">
          <span className="stat-label">Pass Rate</span>
          <span className="stat-value ok">
            {passRate}%
            <span className="muted" style={{ fontSize: "12px", fontWeight: 400, marginLeft: "6px" }}>
              ({u.runs_passed}/{u.total_runs})
            </span>
          </span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            accepted
          </span>
        </div>

        <div className="card stat">
          <span className="stat-label">Tokens</span>
          <span className="stat-value">{formatTokens(u.total_tokens)}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            ~{formatTokens(avgTokensPerRun)} / run
          </span>
        </div>

        <div className="card stat">
          <span className="stat-label">Cost</span>
          <span className="stat-value">{formatCost(u.total_cost)}</span>
          <span className="muted" style={{ fontSize: "11px", marginTop: "4px" }}>
            ~{formatCost(avgCostPerRun)} / run
          </span>
        </div>
      </section>

      {/* Daily Volume Bar Chart */}
      <section className="card">
        <div className="card-head">
          <div className="card-title">Activity</div>
        </div>

        {u.per_day.length === 0 ? (
          <div className="empty" style={{ padding: "32px 20px" }}>
            No activity recorded in the last {u.days} days.
          </div>
        ) : (
          <div className="bars" style={{ height: "160px", paddingTop: "16px" }}>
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
                      background: d.runs > 0 ? "var(--indigo)" : "var(--surface-3)",
                      borderRadius: "3px 3px 0 0",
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
            <div className="card-title">Models</div>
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
                                  background: "var(--indigo)",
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
            <div className="card-title">Status</div>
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
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {u.per_status.map((s) => {
                    const pct = u.total_runs > 0 ? Math.round((s.runs / u.total_runs) * 100) : 0;
                    return (
                      <tr key={s.status}>
                        <td>
                          <span className={`badge status-${s.status}`}>{s.status}</span>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {s.runs}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                width: 80,
                                height: 4,
                                background: "var(--surface-3)",
                                borderRadius: 2,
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
