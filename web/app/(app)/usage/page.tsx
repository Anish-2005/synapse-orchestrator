import { formatCost, formatTokens } from "@/components/StatusBadge";
import { fetchUsage } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const u = await fetchUsage(30);
  const maxRuns = Math.max(1, ...u.per_day.map((d) => d.runs));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">Billing</div>
          <h1>Usage</h1>
          <p className="sub">Token and cost aggregation for your organization over the last {u.days} days.</p>
        </div>
      </header>

      <section className="stat-grid">
        <div className="card stat">
          <span className="stat-value">{u.total_runs}</span>
          <span className="stat-label">runs</span>
        </div>
        <div className="card stat">
          <span className="stat-value ok">{u.runs_passed}</span>
          <span className="stat-label">passed</span>
        </div>
        <div className="card stat">
          <span className="stat-value accent">{formatTokens(u.total_tokens)}</span>
          <span className="stat-label">tokens</span>
        </div>
        <div className="card stat">
          <span className="stat-value accent">{formatCost(u.total_cost)}</span>
          <span className="stat-label">estimated cost</span>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Runs per day</h2>
        </div>
        {u.per_day.length === 0 ? (
          <p className="empty">No runs in the last {u.days} days.</p>
        ) : (
          <div className="bars">
            {u.per_day.map((d) => (
              <div key={d.date} className="bar-col" title={`${d.date}: ${d.runs} runs, ${formatTokens(d.tokens)} tokens, ${formatCost(d.cost)}`}>
                <div className="bar" style={{ height: `${Math.max(4, (d.runs / maxRuns) * 100)}%` }} />
                <span className="bar-label mono">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h2>By model</h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Runs</th>
                  <th>Tokens in</th>
                  <th>Tokens out</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {u.per_model.map((m) => (
                  <tr key={m.model}>
                    <td className="mono">{m.model}</td>
                    <td>{m.runs}</td>
                    <td className="mono">{formatTokens(m.tokens_in)}</td>
                    <td className="mono">{formatTokens(m.tokens_out)}</td>
                    <td className="mono">{formatCost(m.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>By status</h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Runs</th>
                </tr>
              </thead>
              <tbody>
                {u.per_status.map((s) => (
                  <tr key={s.status}>
                    <td>{s.status}</td>
                    <td>{s.runs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
