"""Dispatch a run to a configured queue or a local background thread.

Mode selection (from settings.dispatch_mode):
  - "celery"  -> send task to the Redis-backed Celery broker (full stack)
  - "vercel"  -> send task to the Vercel Queue subscriber
  - "inline"  -> run in a daemon thread inside the API process (dev / tests)
"""
from __future__ import annotations

import logging
import threading

from .settings import get_settings

log = logging.getLogger("synapse.dispatch")
RUN_QUEUE_TOPIC = "synapse-runs"


def dispatch_run(run_id: str) -> str:
    mode = get_settings().dispatch_mode
    if mode == "vercel":
        from vercel.queue.sync import QueueClient

        result = QueueClient().send(RUN_QUEUE_TOPIC, {"run_id": run_id}, idempotency_key=run_id)
        log.info("dispatched run to Vercel Queues", extra={"run_id": run_id, "message_id": result})
        return "queued"

    if mode == "celery":
        from .workers.tasks import execute_run

        result = execute_run.delay(run_id)
        log.info("dispatched run to celery", extra={"run_id": run_id, "task_id": str(result.id)})
        return "queued"
    else:
        from .workers.tasks import run_orchestration

        thread = threading.Thread(target=run_orchestration, args=(run_id,), daemon=True, name=f"run-{run_id}")
        thread.start()
        log.info("dispatched run inline", extra={"run_id": run_id})
        return "running"
