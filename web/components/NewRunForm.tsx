"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";

const ITERATIONS = [1, 2, 3, 5];
const TASK_LIMIT = 20_000;

export function NewRunForm() {
  const router = useRouter();
  const [task, setTask] = useState("");
  const [maxIterations, setMaxIterations] = useState(3);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = task.trim().length >= 5;

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    if (!canSubmit || busy) return;
    setError("");
    setBusy(true);
    try {
      const { run_id } = await clientFetch<{ run_id: string }>("/api/v1/runs", {
        method: "POST",
        body: JSON.stringify({ task: task.trim(), max_iterations: maxIterations }),
      });
      router.push(`/runs/${run_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start the run.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="dispatch-form" onSubmit={submit} aria-labelledby="new-run-title">
      <h2 id="new-run-title">New run</h2>
      <div className="field">
        <label htmlFor="task-input">Task</label>
        <textarea
          id="task-input"
          value={task}
          onChange={(event) => setTask(event.target.value)}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Describe what you want the agents to do."
          rows={3}
          minLength={5}
          maxLength={TASK_LIMIT}
          required
        />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="dispatch-footer">
        <div className="dispatch-options">
          <span id="iteration-limit-label">Iteration limit</span>
          <div className="segment" aria-labelledby="iteration-limit-label" role="group">
            {ITERATIONS.map((count) => (
              <button key={count} type="button" aria-pressed={maxIterations === count} onClick={() => setMaxIterations(count)}>
                {count}
              </button>
            ))}
          </div>
        </div>
        <div className="dispatch-submit">
          <kbd className="composer-shortcut" aria-hidden="true">Ctrl ↵</kbd>
          <button type="submit" className="btn primary" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={busy || !canSubmit}>
            {busy ? <><span className="spinner" /> Starting…</> : "Start run"}
          </button>
        </div>
      </div>
    </form>
  );
}
