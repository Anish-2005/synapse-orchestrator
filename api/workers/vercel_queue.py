"""Private Vercel Queue subscriber for the existing orchestration worker."""
from __future__ import annotations

from starlette.concurrency import run_in_threadpool
from vercel.queue import subscribe

from ..dispatcher import RUN_QUEUE_TOPIC


@subscribe(topic=RUN_QUEUE_TOPIC)
async def execute_queued_run(payload) -> None:
    from .tasks import run_orchestration

    await run_in_threadpool(run_orchestration, payload["run_id"])
