"""
Shared vocabulary for orchestration events.

The orchestrator emits structured events through an `on_event(event_type, payload)`
callback. Both the CLI (rich console) and the web service (Redis / Postgres / WebSocket)
subscribe to the same event types, so a single core loop powers every sink.
"""

from __future__ import annotations

import time
from typing import Any, Callable, Dict, Optional

# --- Event type constants -------------------------------------------------
RUN_STARTED = "run.started"
RUN_COMPLETED = "run.completed"
RUN_FAILED = "run.failed"
RUN_CANCELLED = "run.cancelled"
RUN_STREAM_END = "run.stream_end"

ITERATION_STARTED = "iteration.started"
PLAN_GENERATED = "plan.generated"
AGENT_STARTED = "agent.started"
AGENT_FINISHED = "agent.finished"
AGENT_FAILED = "agent.failed"
SYNTHESIS_STARTED = "synthesis.started"
SYNTHESIS_COMPLETED = "synthesis.completed"
CRITIC_VERDICT = "critic.verdict"
ITERATION_COMPLETED = "iteration.completed"
REARCHITECTING = "run.rearchitecting"

# Order matters for consumers that want a canonical stream ordering.
EVENT_ORDER = [
    RUN_STARTED,
    ITERATION_STARTED,
    PLAN_GENERATED,
    AGENT_STARTED,
    AGENT_FINISHED,
    AGENT_FAILED,
    SYNTHESIS_STARTED,
    SYNTHESIS_COMPLETED,
    CRITIC_VERDICT,
    ITERATION_COMPLETED,
    REARCHITECTING,
    RUN_COMPLETED,
    RUN_FAILED,
    RUN_CANCELLED,
]

EventCallback = Callable[[str, Dict[str, Any]], None]


def build_event(
    event_type: str,
    payload: Dict[str, Any],
    run_id: Optional[str] = None,
    iteration: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Enrich a raw payload with the canonical envelope fields (timestamp, scope).
    The result is a single flattened dict: `{type, ts, run_id?, iteration?, ...fields}`.
    """
    event: Dict[str, Any] = {"type": event_type, "ts": time.time(), **payload}
    if run_id is not None:
        event["run_id"] = run_id
    if iteration is not None:
        event["iteration"] = iteration
    return event


def make_emitter(on_event: Optional[EventCallback], run_id: Optional[str] = None):
    """
    Build a bound emit function. The callback contract stays
    `on_event(event_type, payload)`; `make_emitter` wraps it so callers can just
    do `emit("agent.started", {...})` and get run_id/iteration/ts enrichment
    for free.

    Idempotent: passing an existing emitter back in returns it unchanged, so
    nested callers (e.g. agent_factory receiving the orchestrator's emitter)
    preserve the outer run_id/scope instead of re-wrapping.
    """
    if getattr(on_event, "_synapse_emitter", False):
        return on_event

    def emit(event_type: str, payload: Dict[str, Any], iteration: Optional[int] = None) -> None:
        if on_event is None:
            return
        on_event(event_type, build_event(event_type, payload, run_id=run_id, iteration=iteration))

    emit._synapse_emitter = True  # type: ignore[attr-defined]
    return emit
