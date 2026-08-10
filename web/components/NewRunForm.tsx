"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconSparkles } from "./icons";

const EXAMPLES = [
  "Should we expand into the EU market?",
  "Design a migration plan for our legacy monolith.",
  "Audit our pricing model for 2026.",
  "Plan the launch strategy for a new product.",
];

const EASE = [0.16, 1, 0.3, 1] as const;
const MAX_LEN = 20000;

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

  const pickExample = (text: string) => {
    setTask(text);
    setError("");
  };

  const pct = task.trim().length / MAX_LEN;

  return (
    <motion.form
      className="card run-form"
      onSubmit={submit}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      <div className="grow">
        <label>
          Task
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="e.g. Should we expand into the EU market?"
            rows={3}
            minLength={5}
            maxLength={MAX_LEN}
            required
          />
        </label>
        <div className="form-meta">
          <div className="chip-row" style={{ marginTop: 0 }}>
            <span className="hint" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <IconSparkles width={13} height={13} /> Try:
            </span>
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className="chip" onClick={() => pickExample(ex)}>
                {ex.length > 30 ? `${ex.slice(0, 30)}…` : ex}
              </button>
            ))}
          </div>
          <span className={`char-count${pct > 0.95 ? " warn" : ""}`}>
            {task.trim().length.toLocaleString()} / {MAX_LEN.toLocaleString()}
          </span>
        </div>
      </div>

      <label>
        Max iterations
        <select value={maxIterations} onChange={(e) => setMaxIterations(Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className="field-hint">Retries if the critic rejects.</span>
      </label>

      <div className="run-form-actions">
        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={busy || task.trim().length < 5}>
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
    </motion.form>
  );
}
