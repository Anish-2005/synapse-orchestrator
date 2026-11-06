"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconBolt, IconSparkles } from "./icons";

const EXAMPLES = [
  "Should we expand into the EU market?",
  "Design a migration plan for our legacy monolith.",
  "Audit our pricing model for 2026.",
  "Plan the launch strategy for a new product.",
];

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
            New run
          </div>
          <div className="card-desc">Describe an objective — Synapse assembles the team.</div>
        </div>
      </div>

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
        placeholder="Should we expand into the EU market?"
        aria-label="Task objective for the agent team"
        rows={4}
        minLength={5}
        maxLength={MAX_LEN}
        required
      />

      <div className="suggestions">
        <span className="suggest-label">
          <IconSparkles width={13} height={13} /> Suggestions
        </span>
        {EXAMPLES.map((ex) => (
          <button key={ex} type="button" className="chip" onClick={() => { setTask(ex); setError(""); }}>
            {ex.length > 30 ? `${ex.slice(0, 30)}…` : ex}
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
          }}
        >
          {error}
        </div>
      )}

      <div className="form-foot">
        <div className="iter-picker">
          <span className="iter-label">Max iterations</span>
          <div className="stepper">
            <button
              type="button"
              onClick={() => setMaxIterations((n) => Math.max(MIN_ITER, n - 1))}
              disabled={maxIterations <= MIN_ITER}
              aria-label="Decrease iterations"
            >
              −
            </button>
            <span className="stepper-val">{maxIterations}</span>
            <button
              type="button"
              onClick={() => setMaxIterations((n) => Math.min(MAX_ITER, n + 1))}
              disabled={maxIterations >= MAX_ITER}
              aria-label="Increase iterations"
            >
              +
            </button>
          </div>
          <span className="iter-hint">retries if the critic rejects</span>
        </div>

        <div className="form-foot-right">
          <span className="char-meter" title={`${task.trim().length.toLocaleString()} of ${MAX_LEN.toLocaleString()}`}>
            <span className="meter">
              <span style={{ width: `${Math.min(100, pct * 100)}%`, background: pct > 0.95 ? "var(--amber)" : undefined }} />
            </span>
            {task.trim().length.toLocaleString()} / {MAX_LEN.toLocaleString()}
          </span>
          <button className="btn primary" disabled={busy || !canSubmit} title="Submit task (Ctrl+Enter)">
            {busy ? (
              <>
                <span className="spinner" /> Starting…
              </>
            ) : (
              <>
                Start run <IconArrowRight width={15} height={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </motion.form>
  );
}
