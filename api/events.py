"""
Event layer backed by the in-memory store.

Every orchestration event is appended to the run's event list (the source of
truth for live streaming and replay) and the side-effect rows (`iterations`,
`runs`) are maintained from the same stream. Redis pub/sub remains a fast
delivery accelerator on top; if Redis is unavailable the WebSocket handler
falls back to polling the store.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from .broker import publish_event
from .cache import Event, Run, _iteration, store
from .timeutil import utcnow

log = logging.getLogger("synapse.events")


def _apply_side_effects(event: Dict[str, Any]) -> None:
    etype = event.get("type")
    run_id = event.get("run_id")
    iteration = event.get("iteration")

    if etype == "run.started":
        run = store.get_run(run_id)
        if run and run.status == "queued":
            run.status = "running"
            store.save_run(run)

    elif etype == "iteration.started" and iteration:
        _iteration_for(run_id, iteration)
        run = store.get_run(run_id)
        if run:
            run.current_iteration = iteration
            store.save_run(run)

    elif etype == "plan.generated" and iteration:
        row = _iteration_for(run_id, iteration)
        row.plan_json = event.get("plan")
        store.save_iteration(row)

    elif etype == "synthesis.completed" and iteration:
        row = _iteration_for(run_id, iteration)
        row.report = event.get("report")
        store.save_iteration(row)

    elif etype == "critic.verdict" and iteration:
        row = _iteration_for(run_id, iteration)
        row.verdict_json = {
            "passed": event.get("passed"),
            "score": event.get("score"),
            "feedback": event.get("feedback", ""),
        }
        store.save_iteration(row)

    elif etype == "iteration.completed" and iteration:
        row = _iteration_for(run_id, iteration)
        row.accepted = bool(event.get("accepted"))
        store.save_iteration(row)
        run = store.get_run(run_id)
        if run:
            run.iterations_completed = iteration
            store.save_run(run)


def _iteration_for(run_id: str, number: int):
    row = store.get_iteration(run_id, number)
    if row is None:
        row = _iteration(run_id, number)
        store.save_iteration(row)
    return row


def persist_and_publish(event: Dict[str, Any]) -> Dict[str, Any]:
    """
    Append one orchestration event (plus its side effects) to the store and
    publish it to the run's Redis channel. Returns the serialized event dict.
    """
    run_id = event.get("run_id", "")
    row: Event = store.add_event(run_id, event.get("type", ""), event)
    _apply_side_effects(event)
    serialized = {
        "id": row.id,
        "run_id": row.run_id,
        "type": row.type,
        "ts": event.get("ts") or row.created_at.timestamp(),
        "payload": event,
    }

    publish_event(row.run_id, serialized)
    return serialized


def get_events_after(run_id: str, after_id: int, limit: int = 200) -> List[Dict[str, Any]]:
    rows = store.get_events_after(run_id, after_id, limit)
    return [serialize_event(r) for r in rows]


def serialize_event(row: Event) -> Dict[str, Any]:
    return {
        "id": row.id,
        "run_id": row.run_id,
        "type": row.type,
        "ts": (row.payload_json or {}).get("ts", row.created_at.timestamp()),
        "payload": row.payload_json or {},
    }


def load_run(run_id: str) -> Optional[Run]:
    return store.get_run(run_id)
