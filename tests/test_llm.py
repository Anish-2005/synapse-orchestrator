"""
Mock-mode determinism tests for the LLM wrapper. No key set in tests, so the
module is in mock mode by default and everything runs offline at zero cost.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from core import llm


def test_mock_mode_active_by_default():
    assert llm.USE_MOCK is True, "test env must not have GROQ_API_KEY set"


def test_mock_response_is_deterministic():
    a = llm._mock_response("generic system", "some prompt")
    b = llm._mock_response("generic system", "some prompt")
    assert a == b


def test_meta_planner_mock_returns_valid_json():
    raw = llm._mock_response(llm.SYSTEM_PROMPT if hasattr(llm, "SYSTEM_PROMPT") else "meta-planner", "TASK: x")
    import json
    parsed = json.loads(raw)
    assert "agents" in parsed


def test_mock_critic_state_reset():
    llm.reset_mock_state()
    first = llm._mock_response("critic", "report")
    second = llm._mock_response("critic", "report")
    import json
    assert json.loads(first)["passed"] is False
    assert json.loads(second)["passed"] is True


def test_usage_sink_contextvar_isolation():
    import threading

    class FakeUsage:
        prompt_tokens = 10
        completion_tokens = 5
        total_tokens = 15

    results = {}

    def worker(worker_id: str):
        sink = []
        llm.set_usage_sink(sink)
        llm._record_usage("test-model", FakeUsage())
        results[worker_id] = sink

    t1 = threading.Thread(target=worker, args=("w1",))
    t2 = threading.Thread(target=worker, args=("w2",))
    t1.start()
    t2.start()
    t1.join()
    t2.join()

    assert len(results["w1"]) == 1
    assert len(results["w2"]) == 1
    assert results["w1"][0]["total_tokens"] == 15
    assert results["w2"][0]["total_tokens"] == 15
    # The parent thread's sink should remain unaffected
    assert llm.get_usage_sink() is None


if __name__ == "__main__":
    test_mock_mode_active_by_default()
    test_mock_response_is_deterministic()
    test_meta_planner_mock_returns_valid_json()
    test_mock_critic_state_reset()
    print("\nAll llm tests passed.")
