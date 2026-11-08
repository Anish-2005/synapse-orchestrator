"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clientFetch } from "@/lib/client";
import { IconArrowRight } from "./icons";

const ITERATION_PRESETS = [1, 2, 3, 5];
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
            placeholder="Describe a task or objective for the agent team..."
            rows={2}
            minLength={5}
            maxLength={MAX_LEN}
            required
          />
        </div>

        {error && <div className="composer-error">{error}</div>}

        <div className="composer-toolbar">
          <div className="composer-tools-left">
            <span className="composer-hint-label">Retries:</span>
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

          <div className="composer-tools-right">
            <span className="composer-kbd-hint">Ctrl+↵</span>
            <button
              type="submit"
              className="btn primary small"
              disabled={busy || !canSubmit}
            >
              {busy ? (
                <>
                  <span className="spinner" /> Starting…
                </>
              ) : (
                <>
                  Run
                  <IconArrowRight width={12} height={12} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
