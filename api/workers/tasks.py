"""
The job the worker executes. This same function powers both Celery dispatch
(separate worker process, Redis broker) and inline dispatch (a background
thread in the API process, used in dev/tests). It:

  - marks the run `running`,
  - runs the core orchestrator with an event sink that stores every event
    and side-effect row (see api/events.py),
  - tallies token usage from the LLM sink and computes cost,
  - finalizes the run (status, trace JSON, totals, stream-end sentinel).
"""
from __future__ import annotations

import logging

from core import llm, orchestrator

from .. import database as _db
from ..events import persist_and_publish
from ..pricing import estimate_cost
from ..repo import run_repo
from ..settings import get_settings
from ..timeutil import utcnow

log = logging.getLogger("synapse.worker")


def run_orchestration(run_id: str) -> None:
    settings = get_settings()
    usage_sink: list = []
    llm.set_usage_sink(usage_sink)

    try:
        db = _db.SessionLocal()
        try:
            run = run_repo.get(db, run_id)
            if run is None:
                log.warning("run not found, skipping", extra={"run_id": run_id})
                return
            if run.status == "cancelled":
                run.finished_at = utcnow()
                run.error = "cancelled before start"
                run_repo.save(db, run)
                return
            run.status = "running"
            run.started_at = utcnow()
            run.model = settings.groq_model
            run_repo.save(db, run)
            task, max_iterations = run.task, run.max_iterations
        finally:
            db.close()

        def cancellation_check() -> bool:
            db2 = _db.SessionLocal()
            try:
                current = run_repo.get(db2, run_id)
                return bool(current and current.status == "cancelled")
            finally:
                db2.close()

        history = orchestrator.run(
            task,
            max_iterations=max_iterations,
            trace_path=None,
            on_event=lambda _t, payload: persist_and_publish(payload),
            run_id=run_id,
            cancellation_check=cancellation_check,
        )

        tokens_in = sum(u.get("prompt_tokens", 0) for u in usage_sink)
        tokens_out = sum(u.get("completion_tokens", 0) for u in usage_sink)
        total_tokens = tokens_in + tokens_out
        total_cost = sum(
            estimate_cost(u.get("model", ""), u.get("prompt_tokens", 0), u.get("completion_tokens", 0))
            for u in usage_sink
        )

        accepted = any(h.get("verdict", {}).get("passed") for h in history)

        db3 = _db.SessionLocal()
        try:
            run = run_repo.get(db3, run_id)
            if run is None:
                return
            run.iterations_completed = len(history)
            run.current_iteration = len(history)
            run.trace_json = {"task": task, "history": history}
            run.tokens_in = tokens_in
            run.tokens_out = tokens_out
            run.total_tokens = total_tokens
            run.total_cost = round(total_cost, 6)
            run.finished_at = utcnow()
            if run.status == "cancelled":
                pass  # status stays cancelled; the user asked for it
            else:
                run.status = "completed"
                run.passed = accepted
                run.final_report = history[-1]["report"] if history else None
            run_repo.save(db3, run)
        finally:
            db3.close()

        _stream_end(run_id, {"status": "completed", "accepted": bool(accepted)})
    except Exception as exc:  # noqa: BLE001
        log.exception("orchestration run failed", extra={"run_id": run_id})
        try:
            db4 = _db.SessionLocal()
            try:
                run = run_repo.get(db4, run_id)
                if run and run.status != "cancelled":
                    run.status = "failed"
                    run.error = str(exc)
                    run.finished_at = utcnow()
                    run_repo.save(db4, run)
            finally:
                db4.close()
            _stream_end(run_id, {"status": "failed", "error": str(exc)})
        except Exception:  # noqa: BLE001
            log.exception("failed to finalize run", extra={"run_id": run_id})
    finally:
        llm.set_usage_sink(None)


def _stream_end(run_id: str, extra: dict) -> None:
    from core.events import RUN_STREAM_END, build_event

    event = build_event(RUN_STREAM_END, {"status": "end", **extra}, run_id=run_id)
    persist_and_publish(event)


def execute_run(run_id: str) -> None:
    """Celery task (name: synapse.execute_run)."""
    run_orchestration(run_id)


# register the Celery task
from .celery_app import celery_app  # noqa: E402

celery_app.task(name="synapse.execute_run")(execute_run)

