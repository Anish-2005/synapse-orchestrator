"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";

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

  return (
    <form className="card run-form" onSubmit={submit}>
      <label className="grow">
        Task
        <textarea
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="e.g. Should we expand into the EU market?"
          rows={3}
          minLength={5}
          required
        />
      </label>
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
      </div>
    </form>
  );
}
