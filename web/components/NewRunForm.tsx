"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";
import { IconArrowRight } from "./icons";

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
    <section className="composer-card">
      <form onSubmit={submit}>
        <div className="composer-input-wrap">
          <label htmlFor="task-input" className="sr-only">
            Mission Objective
          </label>
          <textarea
            id="task-input"
            className="composer-textarea"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canSubmit && !busy) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Describe an objective or instruction set for the dynamic multi-agent team..."
            rows={3}
            minLength={5}
            maxLength={MAX_LEN}
            required
          />
        </div>

        {error && <div className="composer-error">{error}</div>}

        <div className="composer-toolbar">
          <div className="composer-tools-left">
            <div className="composer-segment-group">
              <span className="composer-hint-label">Critic retries:</span>
              <div className="composer-segment" role="group" aria-label="Max iterations">
                {ITERATION_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`composer-seg-btn${maxIterations === p ? " active" : ""}`}
                    onClick={() => setMaxIterations(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="composer-template-group">
              <span className="composer-hint-label">Templates:</span>
              <div className="composer-templates">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.category}
                    type="button"
                    className="composer-template-pill"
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

          <div className="composer-tools-right">
            <span className="composer-kbd-hint">Ctrl+↵</span>
            <button
              type="submit"
              className="btn primary small"
              disabled={busy || !canSubmit}
            >
              {busy ? (
                <>
                  <span className="spinner" /> Synthesizing…
                </>
              ) : (
                <>
                  Execute Run
                  <IconArrowRight width={13} height={13} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
