"""
The job the worker executes. This same function powers both Celery dispatch
(separate worker process, Redis broker) and inline dispatch (a background
thread in the API process, used in dev/tests). It:

  - marks the run `running`,
  - runs the core orchestrator with an event sink that stores every event
    and side-effect row (see synapse_api/events.py),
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
from .celery_app import celery_app

log = logging.getLogger("synapse.worker")


def run_orchestration(run_id: str) -> None:
    settings = get_settings()
    usage_sink: list = []
    llm.set_usage_sink(usage_sink)

    try:
        with _db.SessionLocal() as db:
            claimed = run_repo.transition(
                db, run_id, ("queued",), "running", started_at=utcnow(),
                model=settings.groq_model if settings.groq_api_key else "mock",
            )
            if not claimed:
                log.info("run is no longer queued", extra={"run_id": run_id})
                return
            run = run_repo.get(db, run_id)
            if run is None:
                return
            task, max_iterations = run.task, run.max_iterations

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

        stats = {
            "iterations_completed": len(history),
            "current_iteration": len(history),
            "trace_json": {"task": task, "history": history},
            "tokens_in": tokens_in,
            "tokens_out": tokens_out,
            "total_tokens": total_tokens,
            "total_cost": round(total_cost, 6),
        }
        with _db.SessionLocal() as db:
            completed = run_repo.transition(
                db, run_id, ("running",), "completed", passed=accepted, finished_at=utcnow(),
                final_report=history[-1]["report"] if history else None, **stats,
            )
            cancelled = not completed and run_repo.transition(db, run_id, ("cancelled",), "cancelled", **stats)

        if completed:
            _stream_end(run_id, {"status": "completed", "accepted": accepted})
        elif cancelled:
            _stream_end(run_id, {"status": "cancelled"})
    except Exception as exc:  # noqa: BLE001
        log.exception("orchestration run failed", extra={"run_id": run_id})
        try:
            with _db.SessionLocal() as db:
                failed = run_repo.transition(
                    db, run_id, ("running",), "failed", error="The run could not be completed.", finished_at=utcnow(),
                )
                run = run_repo.get(db, run_id)
            if failed:
                _stream_end(run_id, {"status": "failed", "error": "The run could not be completed."})
            elif run and run.status == "cancelled":
                _stream_end(run_id, {"status": "cancelled"})
        except Exception:  # noqa: BLE001
            log.exception("failed to finalize run", extra={"run_id": run_id})
    finally:
        llm.set_usage_sink(None)


def _stream_end(run_id: str, extra: dict) -> None:
    from core.events import RUN_STREAM_END, build_event

    event = build_event(RUN_STREAM_END, {"status": "end", **extra}, run_id=run_id)
    persist_and_publish(event)


@celery_app.task(name="synapse.execute_run", ignore_result=True)
def execute_run(run_id: str) -> None:
    """Celery task (name: synapse.execute_run)."""
    run_orchestration(run_id)

