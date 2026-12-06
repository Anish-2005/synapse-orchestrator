"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconLayers, IconPlus } from "./icons";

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
    <section className="card composer" aria-labelledby="new-run-title">
      <div className="card-head">
        <div className="section-title">
          <span className="section-icon"><IconPlus width={20} height={20} /></span>
          <div>
            <h2 id="new-run-title">New run</h2>
            <p>Give the agent team a task to complete.</p>
          </div>
        </div>
      </div>
      <form onSubmit={submit}>
        <div className="composer-body">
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
              placeholder="Describe the outcome you need, along with any constraints or context."
              rows={3}
              minLength={5}
              maxLength={TASK_LIMIT}
              required
            />
          </div>
          <fieldset className="composer-settings">
            <legend><IconLayers width={15} height={15} /> Iteration limit</legend>
            <div className="segment composer-options">
              {ITERATIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  aria-pressed={maxIterations === count}
                  onClick={() => setMaxIterations(count)}
                >
                  {count}
                </button>
              ))}
            </div>
            <p>Includes the first attempt and any revisions requested by the critic.</p>
          </fieldset>
        </div>
        {error && <p className="error composer-error" role="alert">{error}</p>}
        <div className="composer-footer">
          <span className="composer-shortcut"><kbd>Ctrl</kbd> <kbd>↵</kbd> <span>to start</span></span>
          <button type="submit" className="btn primary" disabled={busy || !canSubmit}>
            {busy ? <><span className="spinner" /> Starting…</> : <>Start run <IconArrowRight width={16} height={16} /></>}
          </button>
        </div>
      </form>
    </section>
  );
}
