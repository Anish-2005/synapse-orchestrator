"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconBolt, IconSparkles } from "./icons";

const EXAMPLES = [
  {
    category: "Strategy",
    task: "Should we expand our B2B SaaS into the European market this quarter?",
  },
  {
    category: "Architecture",
    task: "Design a fault-tolerant event-driven migration plan for our legacy monolithic service.",
  },
  {
    category: "Pricing",
    task: "Audit our subscription tiers and propose an enterprise usage-based pricing model.",
  },
  {
    category: "Security",
    task: "Perform a threat model and compliance review for zero-trust API access.",
  },
];

const ITERATION_PRESETS = [1, 2, 3, 5, 8];
const EASE = [0.16, 1, 0.3, 1] as const;
const MAX_LEN = 20000;
const MIN_ITER = 1;
const MAX_ITER = 10;

export function NewRunForm() {
  const router = useRouter();
  const [task, setTask] = useState("");
  const [maxIterations, setMaxIterations] = useState(3);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim() || busy) return;
    setError("");
    setBusy(true);
    try {
      const { run_id } = await clientFetch<{ run_id: string; status: string }>("/api/v1/runs", {
        method: "POST",
        body: JSON.stringify({ task: task.trim(), max_iterations: maxIterations }),
      });
      router.push(`/runs/${run_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit run");
    } finally {
      setBusy(false);
    }
  };

  const pct = task.trim().length / MAX_LEN;
  const canSubmit = task.trim().length >= 5;

  return (
    <motion.form
      className="card new-run"
      onSubmit={submit}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      <div className="card-head">
        <div>
          <div className="card-title">
            <span className="card-title-icon">
              <IconBolt width={15} height={15} />
            </span>
            New orchestration run
          </div>
          <div className="card-desc">
            Define an objective — Synapse dynamically composes, executes, and evaluates a multi-agent team.
          </div>
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <label htmlFor="task-input" className="sr-only">
          Task objective
        </label>
        <textarea
          id="task-input"
          className="task-input"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canSubmit && !busy) {
              e.preventDefault();
              submit(e);
            }
          }}
          placeholder="E.g. Analyze market entry risks and architect a microservices transition roadmap..."
          aria-label="Task objective for the agent team"
          rows={4}
          minLength={5}
          maxLength={MAX_LEN}
          required
        />
        {task && (
          <button
            type="button"
            onClick={() => setTask("")}
            title="Clear prompt"
            style={{
              position: "absolute",
              right: 12,
              top: 12,
              background: "rgba(18, 20, 29, 0.75)",
              border: "1px solid var(--border)",
              color: "var(--muted)",
              borderRadius: "4px",
              padding: "2px 6px",
              cursor: "pointer",
              fontSize: "11px",
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Suggestion Chips */}
      <div className="suggestions" style={{ marginTop: 10 }}>
        <span className="suggest-label">
          <IconSparkles width={13} height={13} /> Examples
        </span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.category}
            type="button"
            className="chip"
            onClick={() => {
              setTask(ex.task);
              setError("");
            }}
            title={ex.task}
          >
            <span style={{ color: "var(--indigo)", fontWeight: 600, marginRight: 4 }}>
              {ex.category}:
            </span>
            {ex.task.slice(0, 32)}…
          </button>
        ))}
      </div>

      {error && (
        <div
          className="error"
          style={{
            background: "var(--red-soft)",
            border: "1px solid rgba(244,122,134,0.3)",
            padding: "9px 12px",
            borderRadius: 8,
            marginTop: 10,
          }}
        >
          {error}
        </div>
      )}

      {/* Form Footer Controls */}
      <div className="form-foot" style={{ marginTop: 14 }}>
        <div className="iter-picker">
          <span className="iter-label">Critic Retries</span>
          <div className="segment" style={{ marginBottom: 0 }}>
            {ITERATION_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className={maxIterations === p ? "active" : ""}
                onClick={() => setMaxIterations(p)}
                style={{ padding: "3px 9px", fontSize: "12px" }}
              >
                {p}
              </button>
            ))}
          </div>
          <span className="iter-hint">max passes if critic rejects</span>
        </div>

        <div className="form-foot-right">
          <span
            className="char-meter"
            title={`${task.trim().length.toLocaleString()} of ${MAX_LEN.toLocaleString()}`}
          >
            <span className="meter">
              <span
                style={{
                  width: `${Math.min(100, pct * 100)}%`,
                  background: pct > 0.95 ? "var(--amber)" : undefined,
                }}
              />
            </span>
            {task.trim().length.toLocaleString()} chars
          </span>

          <button
            type="submit"
            className="btn primary"
            disabled={busy || !canSubmit}
            title="Submit task (Ctrl+Enter or Cmd+Enter)"
          >
            {busy ? (
              <>
                <span className="spinner" /> Assembling team…
              </>
            ) : (
              <>
                Start run <IconArrowRight width={15} height={15} />
                <kbd
                  style={{
                    marginLeft: 4,
                    fontSize: "10px",
                    opacity: 0.75,
                    border: "1px solid rgba(0,0,0,0.3)",
                    padding: "1px 4px",
                    borderRadius: "3px",
                  }}
                >
                  ↵
                </kbd>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.form>
  );
}
