"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

import { clientFetch } from "@/lib/client";

const EXAMPLES = [
  "Should we expand into the EU market?",
  "Design a migration plan for our legacy monolith.",
  "Audit our pricing model for 2026.",
  "Plan the launch strategy for a new product.",
];

const EASE = [0.22, 1, 0.36, 1] as const;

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

  return (
    <motion.form
      className="card run-form"
      onSubmit={submit}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <label className="grow">
          Task
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="e.g. Should we expand into the EU market?"
            rows={3}
            minLength={5}
            maxLength={20000}
            required
          />
        </label>
        <div className="chip-row" style={{ marginTop: 10, marginBottom: 0 }}>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="chip" onClick={() => pickExample(ex)}>
              {ex.length > 34 ? `${ex.slice(0, 34)}…` : ex}
            </button>
          ))}
        </div>
      </div>
      <label className="narrow">
        Max iterations
        <select value={maxIterations} onChange={(e) => setMaxIterations(Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="run-form-actions">
        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={busy || task.trim().length < 5}>
          {busy ? "Starting…" : "Start run"}
        </button>
        <span className="char-count">{task.trim().length.toLocaleString()} / 20,000</span>
      </div>
    </motion.form>
  );
}
