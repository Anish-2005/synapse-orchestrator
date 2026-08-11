import { formatCost, formatTokens } from "@/components/StatusBadge";
import { IconCheckCircle, IconCoins, IconCpu, IconLayers, IconXCircle } from "@/components/icons";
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
          <div className="stat-head">
            <span className="stat-label">runs</span>
            <span className="stat-icon">
              <IconLayers width={15} height={15} />
            </span>
          </div>
          <span className="stat-value">{u.total_runs}</span>
        </div>
        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">passed</span>
            <span className="stat-icon">
              <IconCheckCircle width={15} height={15} />
            </span>
          </div>
          <span className="stat-value ok">{u.runs_passed}</span>
        </div>
        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">tokens</span>
            <span className="stat-icon">
              <IconCpu width={15} height={15} />
            </span>
          </div>
          <span className="stat-value accent">{formatTokens(u.total_tokens)}</span>
        </div>
        <div className="card stat">
          <div className="stat-head">
            <span className="stat-label">estimated cost</span>
            <span className="stat-icon">
              <IconCoins width={15} height={15} />
            </span>
          </div>
          <span className="stat-value accent">{formatCost(u.total_cost)}</span>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconLayers width={15} height={15} />
              </span>
              Runs per day
            </div>
            <div className="card-desc">Last {u.days} days</div>
          </div>
        </div>
        {u.per_day.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconXCircle width={18} height={18} />
            </span>
            No runs in the last {u.days} days.
          </div>
        ) : (
          <div className="bars">
            {u.per_day.map((d) => (
              <div key={d.date} className="bar-col">
                <div className="bar-tip">
                  <strong>{d.date}</strong>
                  <br />
                  {d.runs} run{d.runs === 1 ? "" : "s"} · {formatTokens(d.tokens)} tokens · {formatCost(d.cost)}
                </div>
                <div className="bar" style={{ height: `${Math.max(4, (d.runs / maxRuns) * 100)}%` }} />
                <span className="bar-label">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <div>
              <div className="card-title">
                <span className="card-title-icon">
                  <IconCpu width={15} height={15} />
                </span>
                By model
              </div>
              <div className="card-desc">Token spend per model</div>
            </div>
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
            <div>
              <div className="card-title">
                <span className="card-title-icon">
                  <IconLayers width={15} height={15} />
                </span>
                By status
              </div>
              <div className="card-desc">Outcome distribution</div>
            </div>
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
                    <td>
                      <span className="badge muted" style={{ textTransform: "none" }}>
                        {s.status}
                      </span>
                    </td>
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
