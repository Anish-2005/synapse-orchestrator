import { IconBolt, IconGitBranch, IconSparkles } from "@/components/icons";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <div className="auth-container">
        <aside className="auth-showcase">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <span
              style={{
                display: "inline-grid",
                placeItems: "center",
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "var(--grad)",
                color: "#05080f",
                fontWeight: 800,
                fontSize: 16,
              }}
            >
              ◆
            </span>
            <span
              style={{
                fontFamily: "var(--mono)",
                fontWeight: 700,
                letterSpacing: "0.2em",
                fontSize: 14,
                color: "var(--text)",
              }}
            >
              SYNAPSE
            </span>
          </div>

          <h2 className="auth-showcase-title">
            Self-Architecting <br />
            <span
              style={{
                background: "var(--grad-text)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Multi-Agent Orchestrator
            </span>
          </h2>

          <p className="auth-showcase-desc">
            Submit any complex objective. Synapse dynamically synthesizes specialized agent teams,
            executes coordinated workflows over real-time DAGs, and iterates until the Critic passes.
          </p>

          <div className="auth-showcase-features">
            <div className="auth-feature-item">
              <span className="auth-feature-icon">
                <IconGitBranch width={16} height={16} />
              </span>
              <div>
                <strong style={{ fontSize: 13, color: "var(--text)", display: "block" }}>
                  Dynamic Team Architecture
                </strong>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  Agents are synthesized on-the-fly with bespoke system prompts and tools.
                </span>
              </div>
            </div>

            <div className="auth-feature-item">
              <span className="auth-feature-icon">
                <IconSparkles width={16} height={16} />
              </span>
              <div>
                <strong style={{ fontSize: 13, color: "var(--text)", display: "block" }}>
                  Iterative Critic Loop
                </strong>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  Automated verification and adaptive re-architecting for verified quality.
                </span>
              </div>
            </div>

            <div className="auth-feature-item">
              <span className="auth-feature-icon">
                <IconBolt width={16} height={16} />
              </span>
              <div>
                <strong style={{ fontSize: 13, color: "var(--text)", display: "block" }}>
                  Live Observability Stream
                </strong>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  Real-time token metrics, execution traces, and interactive execution graphs.
                </span>
              </div>
            </div>
          </div>
        </aside>

        <main style={{ flex: "0 1 420px", width: "100%", maxWidth: 420 }}>{children}</main>
      </div>
    </div>
  );
}
