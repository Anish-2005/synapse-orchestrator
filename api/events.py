"""
Event persistence layer.

Every orchestration event is written to the `events` table (the source of
truth for live streaming and replay) and the side-effect rows (`iterations`,
`agent_executions`, `runs`) are maintained from the same stream. Redis
pub/sub is a fast-delivery accelerator layered on top; persistence to
Postgres is authoritative, so the WebSocket handler can always recover by
polling the DB.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select

from .broker import publish_event
from .database import SessionLocal
from .models import AgentExecution, Event, Iteration, Run

log = logging.getLogger("synapse.events")

TERMINAL_TYPES = {"run.completed", "run.failed", "run.cancelled"}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iteration_row(db, run_id: str, number: int) -> Iteration:
    row = db.execute(
        select(Iteration).where(
            Iteration.run_id == run_id, Iteration.iteration_number == number
        )
    ).scalar_one_or_none()
    if row is None:
        row = Iteration(run_id=run_id, iteration_number=number)
        db.add(row)
        db.flush()
    return row


def _apply_side_effects(db, event: Dict[str, Any]) -> None:
    etype = event.get("type")
    run_id = event.get("run_id")
    iteration = event.get("iteration")

    if etype == "run.started":
        run = db.get(Run, run_id)
        if run and run.status == "queued":
            run.status = "running"

    elif etype == "iteration.started" and iteration:
        _iteration_row(db, run_id, iteration)
        run = db.get(Run, run_id)
        if run:
            run.current_iteration = iteration

    elif etype == "plan.generated" and iteration:
        row = _iteration_row(db, run_id, iteration)
        row.plan_json = event.get("plan")

    elif etype == "agent.started" and iteration:
        it_row = _iteration_row(db, run_id, iteration)
        db.add(
            AgentExecution(
                run_id=run_id,
                iteration_id=it_row.id,
                agent_id=event.get("agent_id", ""),
                role=event.get("role", ""),
                status="running",
            )
        )

    elif etype == "agent.finished" and iteration:
        it_row = _iteration_row(db, run_id, iteration)
        row = db.execute(
            select(AgentExecution).where(
                AgentExecution.run_id == run_id,
                AgentExecution.iteration_id == it_row.id,
                AgentExecution.agent_id == event.get("agent_id"),
                AgentExecution.status == "running",
            )
        ).scalars().first()
        if row:
            row.status = "completed"
            row.output_preview = event.get("output_preview")
            row.finished_at = _now()

    elif etype == "synthesis.completed" and iteration:
        row = _iteration_row(db, run_id, iteration)
        row.report = event.get("report")

    elif etype == "critic.verdict" and iteration:
        row = _iteration_row(db, run_id, iteration)
        row.verdict_json = {
            "passed": event.get("passed"),
            "score": event.get("score"),
            "feedback": event.get("feedback", ""),
        }

    elif etype == "iteration.completed" and iteration:
        row = _iteration_row(db, run_id, iteration)
        row.accepted = bool(event.get("accepted"))
        run = db.get(Run, run_id)
        if run:
            run.iterations_completed = iteration


def persist_and_publish(event: Dict[str, Any]) -> Dict[str, Any]:
    """
    Persist one orchestration event (plus its side effects) and publish it to
    the run's Redis channel. Returns the serialized event dict.
    """
    with SessionLocal() as db:
        row = Event(
            run_id=event.get("run_id", ""),
            type=event.get("type", ""),
            payload_json=event,
        )
        db.add(row)
        db.flush()
        _apply_side_effects(db, event)
        db.commit()
        serialized = {
            "id": row.id,
            "run_id": row.run_id,
            "type": row.type,
            "ts": event.get("ts") or row.created_at.timestamp(),
            "payload": event,
        }

    publish_event(row.run_id, serialized)
    return serialized


def get_events_after(db, run_id: str, after_id: int, limit: int = 200) -> List[Dict[str, Any]]:
    rows = db.execute(
        select(Event)
        .where(Event.run_id == run_id, Event.id > after_id)
        .order_by(Event.id)
        .limit(limit)
    ).scalars().all()
    return [serialize_event(r) for r in rows]


def serialize_event(row: Event) -> Dict[str, Any]:
    return {
        "id": row.id,
        "run_id": row.run_id,
        "type": row.type,
        "ts": (row.payload_json or {}).get("ts", row.created_at.timestamp()),
        "payload": row.payload_json or {},
    }


def load_run(db, run_id: str) -> Optional[Run]:
    return db.get(Run, run_id)
