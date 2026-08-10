"""
Event-emitter contract tests. These pin down the event vocabulary the CLI and
the web service both rely on, so a change to the orchestration core can never
silently break the streaming/UI layers.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from core import orchestrator
from core import events as ev


def test_run_emits_expected_event_sequence():
    seen = []
    orchestrator.run(
        "Should we expand into the EU market?",
        max_iterations=3,
        on_event=lambda t, p: seen.append(t),
        run_id="test-run",
    )

    assert seen[0] == ev.RUN_STARTED
    assert seen[-1] == ev.RUN_COMPLETED
    assert ev.ITERATION_STARTED in seen
    assert ev.PLAN_GENERATED in seen
    assert ev.AGENT_STARTED in seen
    assert ev.AGENT_FINISHED in seen
    assert ev.SYNTHESIS_COMPLETED in seen
    assert ev.CRITIC_VERDICT in seen
    assert ev.ITERATION_COMPLETED in seen

    # mock mode deterministically rejects once, then re-architects and passes
    assert ev.REARCHITECTING in seen, "mock should trigger one re-architecture pass"
    assert seen.count(ev.ITERATION_COMPLETED) == 2


def test_run_returns_full_history():
    history = orchestrator.run("Should we expand into the EU market?", max_iterations=3)
    assert len(history) == 2  # reject (iter 1) -> accept (iter 2)
    for h in history:
        assert "plan" in h and "report" in h and "verdict" in h and "trace" in h
    assert history[-1]["verdict"]["passed"] is True


def test_payloads_are_structured_and_scoped():
    events = []
    orchestrator.run(
        "Should we expand into the EU market?",
        on_event=lambda t, p: events.append((t, p)),
        run_id="run-123",
    )

    plan_evt = next(p for t, p in events if t == ev.PLAN_GENERATED)
    assert "plan" in plan_evt and "agents" in plan_evt["plan"]
    assert plan_evt.get("run_id") == "run-123"

    agent_evt = next(p for t, p in events if t == ev.AGENT_FINISHED)
    assert "agent_id" in agent_evt and "role" in agent_evt
    assert "iteration" in agent_evt

    verdict_evt = next(p for t, p in events if t == ev.CRITIC_VERDICT)
    assert set(["passed", "score", "feedback"]).issubset(verdict_evt)


def test_mock_mode_records_no_llm_usage():
    from core import llm
    sink = []
    llm.set_usage_sink(sink)
    try:
        orchestrator.run("Should we expand into the EU market?", max_iterations=3)
        assert sink == [], "mock mode must stay zero-cost / zero-network"
    finally:
        llm.set_usage_sink(None)


def test_run_failure_emits_run_failed():
    from core import events as ev
    seen = []

    def boom_on_event(t, p):
        seen.append(t)
        if t == ev.PLAN_GENERATED:
            raise RuntimeError("injected failure")

    import pytest
    with pytest.raises(RuntimeError):
        orchestrator.run("Should we expand into the EU market?", on_event=boom_on_event)
    assert seen.count(ev.RUN_FAILED) == 1


if __name__ == "__main__":
    test_run_emits_expected_event_sequence()
    test_run_returns_full_history()
    test_payloads_are_structured_and_scoped()
    test_mock_mode_records_no_llm_usage()
    test_run_failure_emits_run_failed()
    print("\nAll event tests passed.")
