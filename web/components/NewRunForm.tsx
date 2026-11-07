"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconBolt } from "./icons";

const EXAMPLES = [
  {
    category: "Architecture",
    task: "Design a fault-tolerant event-driven migration plan for our legacy monolithic service.",
  },
  {
    category: "Security",
    task: "Perform a comprehensive threat model and compliance review for zero-trust API access.",
  },
  {
    category: "Strategy",
    task: "Evaluate multi-region deployment tradeoffs and latency optimization across EU & US.",
  },
  {
    category: "Pricing",
    task: "Audit subscription tiers and construct an enterprise usage-based compute pricing model.",
  },
];

const ITERATION_PRESETS = [1, 2, 3, 5, 8];
const MAX_LEN = 20000;

export function NewRunForm() {
  const router = useRouter();
  const [task, setTask] = useState("");
  const [maxIterations, setMaxIterations] = useState(3);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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

  const canSubmit = task.trim().length >= 5;

  return (
    <section className="console-panel">
      <div className="console-panel-header">
        <div className="console-panel-title">
          <span className="console-signal-dot" />
          <span className="console-title-text">Execution Console</span>
          <span className="console-tag">Meta-Planner v2</span>
        </div>
        <div className="console-shortcuts">
          <kbd>Ctrl+↵</kbd>
          <span className="console-hint-text">to execute</span>
        </div>
      </div>

      <form onSubmit={submit}>
        <div className="console-body">
          <label htmlFor="task-input" className="sr-only">
            Mission Objective
          </label>
          <textarea
            id="task-input"
            className="console-textarea"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canSubmit && !busy) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Define objective or instruction set for the dynamic multi-agent team..."
            rows={3}
            minLength={5}
            maxLength={MAX_LEN}
            required
          />

          {task && (
            <button
              type="button"
              className="console-clear-btn"
              onClick={() => setTask("")}
              title="Clear input"
            >
              Clear
            </button>
          )}
        </div>

        {error && <div className="console-error-banner">{error}</div>}

        <div className="console-panel-footer">
          <div className="console-footer-left">
            <div className="console-setting-group">
              <span className="console-label">Critic Retries:</span>
              <div className="console-segment" role="group" aria-label="Max iterations">
                {ITERATION_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`console-seg-btn${maxIterations === p ? " active" : ""}`}
                    onClick={() => setMaxIterations(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="console-presets">
              <span className="console-label">Templates:</span>
              <div className="console-preset-list">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.category}
                    type="button"
                    className="console-preset-btn"
                    onClick={() => {
                      setTask(ex.task);
                      setError("");
                    }}
                    title={ex.task}
                  >
                    {ex.category}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="console-footer-right">
            <span className="console-char-counter">
              {task.trim().length.toLocaleString()} / {MAX_LEN.toLocaleString()}
            </span>

            <button
              type="submit"
              className="btn primary"
              disabled={busy || !canSubmit}
              title="Execute run (Ctrl+Enter)"
            >
              {busy ? (
                <>
                  <span className="spinner" /> Synthesizing…
                </>
              ) : (
                <>
                  Execute Run
                  <IconArrowRight width={14} height={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
