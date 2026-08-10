"""
The outer control loop. This is where "self-architecting" actually happens:

  1. Meta-Planner designs a team + topology for the task.
  2. Agent Factory compiles that plan into a real LangGraph graph and runs it.
  3. Critic scores the result.
  4. If it fails, the Critic's feedback goes back to the Meta-Planner, which
     REDESIGNS the team (different agents / dependencies) -- not a retry with
     the same graph. Agent Factory rebuilds a NEW graph for the next pass.

The core loop is sink-agnostic: instead of printing to rich or writing files,
it emits structured events through an optional `on_event(event_type, payload)`
callback. The CLI subscribes and prints; the web service subscribes, persists,
and streams to clients. One core loop, pluggable sinks.

Each iteration's full trace (including the plan itself) is recorded in the
returned history so visualize_trace.py / the web UI can render how the
architecture evolved.
"""
from __future__ import annotations

import json
import time
from typing import Any, Callable, Dict, List, Optional

from . import meta_planner, critic, agent_factory, llm
from .state import SwarmState
from .events import (
    RUN_STARTED,
    RUN_COMPLETED,
    RUN_FAILED,
    RUN_CANCELLED,
    ITERATION_STARTED,
    PLAN_GENERATED,
    CRITIC_VERDICT,
    ITERATION_COMPLETED,
    REARCHITECTING,
    make_emitter,
)

EventCallback = Callable[[str, Dict[str, Any]], None]


def run(
    task: str,
    max_iterations: int = 3,
    trace_path: Optional[str] = None,
    on_event: Optional[EventCallback] = None,
    run_id: Optional[str] = None,
    cancellation_check: Optional[Callable[[], bool]] = None,
) -> List[Dict[str, Any]]:
    """
    Execute the self-architecting loop for `task`.

    Emits events through `on_event(event_type, payload)` as the run progresses.
    Returns the full history list, one entry per iteration. If `trace_path` is
    given, the history is also written there as JSON (CLI mode).

    `cancellation_check` (optional) is polled between iterations; when it returns
    True the loop stops, emits `run.cancelled`, and returns the partial history.
    """
    emit = make_emitter(on_event, run_id=run_id)
    llm.reset_mock_state()

    feedback = None
    full_history = []
    cancelled = False

    emit(RUN_STARTED, {"task": task, "max_iterations": max_iterations})

    try:
        for iteration in range(1, max_iterations + 1):
            if cancellation_check and cancellation_check():
                cancelled = True
                emit(RUN_CANCELLED, {"reason": "cancelled by user"}, iteration=iteration)
                break

            emit(ITERATION_STARTED, {"task": task}, iteration=iteration)

            plan = meta_planner.generate_plan(task, feedback)
            emit(PLAN_GENERATED, {"plan": plan}, iteration=iteration)

            graph = agent_factory.build_graph(plan, on_event=on_event, iteration=iteration)

            state: SwarmState = {"task": task, "agent_outputs": {}, "plan": plan, "trace": []}
            result = graph.invoke(state)

            report = result.get("final_report", "")
            verdict = critic.evaluate(task, report)
            emit(CRITIC_VERDICT, {
                "passed": bool(verdict.get("passed")),
                "score": verdict.get("score"),
                "feedback": verdict.get("feedback", ""),
            }, iteration=iteration)

            full_history.append({
                "iteration": iteration,
                "plan": plan,
                "trace": result.get("trace", []),
                "report": report,
                "verdict": verdict,
                "timestamp": time.time(),
            })

            passed = bool(verdict.get("passed"))
            emit(ITERATION_COMPLETED, {"accepted": passed}, iteration=iteration)

            if passed:
                break

            feedback = verdict.get("feedback", "")
            emit(REARCHITECTING, {"feedback": feedback}, iteration=iteration)
        else:
            # max_iterations exhausted without a pass
            pass
    except Exception as exc:  # noqa: BLE001 - surface run failures to subscribers
        emit(RUN_FAILED, {"error": str(exc), "error_type": type(exc).__name__})
        raise

    if not cancelled:
        accepted = any(h.get("verdict", {}).get("passed") for h in full_history)
        emit(RUN_COMPLETED, {
            "accepted": accepted,
            "iterations_completed": len(full_history),
            "reason": "passed" if accepted else "max_iterations_reached",
        })

    if trace_path:
        with open(trace_path, "w") as f:
            json.dump({"task": task, "history": full_history}, f, indent=2)

    return full_history
