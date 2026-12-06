"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";
import { IconArrowRight, IconCheckCircle, IconCpu, IconGitBranch, IconPlay } from "./icons";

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
    <section className="dispatch" aria-labelledby="new-run-title">
      <form className="dispatch-form" onSubmit={submit}>
        <div className="dispatch-head">
          <span className="dispatch-icon"><IconPlay width={19} height={19} /></span>
          <h2 id="new-run-title">New run</h2>
        </div>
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
            placeholder="Describe the outcome, constraints, and what a good result should include."
            rows={4}
            minLength={5}
            maxLength={TASK_LIMIT}
            required
          />
        </div>
        <fieldset className="dispatch-options">
          <legend>Iteration limit</legend>
          <div className="toolbar">
            <div className="segment" aria-label="Maximum attempts" role="group">
              {ITERATIONS.map((count) => (
                <button key={count} type="button" aria-pressed={maxIterations === count} onClick={() => setMaxIterations(count)}>
                  {count}
                </button>
              ))}
            </div>
            <span className="dispatch-hint">Includes the first attempt and any revisions.</span>
          </div>
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="dispatch-footer">
          <span className="composer-shortcut"><kbd>Ctrl</kbd> <kbd>↵</kbd> <span>to start</span></span>
          <button type="submit" className="btn primary" disabled={busy || !canSubmit}>
            {busy ? <><span className="spinner" /> Starting…</> : <>Start run <IconArrowRight width={16} height={16} /></>}
          </button>
        </div>
      </form>
      <div className="dispatch-map">
        <div className="dispatch-map-head">
          <h3 className="technical-label">Execution path</h3>
          <span className="dispatch-signal" aria-hidden="true" />
        </div>
        <ol className="dispatch-stages">
          <li><IconGitBranch width={18} height={18} /><span>Plan the team</span></li>
          <li><IconCpu width={18} height={18} /><span>Run the agents</span></li>
          <li><IconCheckCircle width={18} height={18} /><span>Review the result</span></li>
        </ol>
        <p className="dispatch-loop">{maxIterations === 1 ? "One attempt" : "Up to " + maxIterations + " attempts"}</p>
      </div>
    </section>
  );
}
