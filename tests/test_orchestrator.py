"""
Runs entirely in mock mode -- no API key, no network, no cost.
Proves: dynamic plan -> dynamic graph -> parallel execution -> synthesis -> critique
all actually wire together correctly.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from core import meta_planner, agent_factory, critic


def test_plan_has_valid_dependency_structure():
    plan = meta_planner.generate_plan("Should we expand into the EU market?")
    ids = {a["id"] for a in plan["agents"]}
    for a in plan["agents"]:
        for dep in a.get("depends_on", []):
            assert dep in ids, f"Plan references unknown dependency: {dep}"
    print("✔ plan dependency structure is valid")


def test_graph_builds_and_runs():
    plan = meta_planner.generate_plan("Should we expand into the EU market?")
    graph = agent_factory.build_graph(plan)
    result = graph.invoke({"task": "Should we expand into the EU market?", "agent_outputs": {}, "trace": []})

    assert "final_report" in result and result["final_report"]
    for agent in plan["agents"]:
        assert agent["id"] in result["agent_outputs"], f"Missing output for {agent['id']}"
    print(f"✔ graph executed all {len(plan['agents'])} agents and produced a synthesized report")


def test_critic_returns_structured_verdict():
    verdict = critic.evaluate("Should we expand into the EU market?", "A short draft report.")
    assert "passed" in verdict and "score" in verdict
    print("✔ critic returns a structured, parseable verdict")


def test_critic_fails_safe_on_malformed_json(monkeypatch):
    from core import llm
    monkeypatch.setattr(critic, "call_llm", lambda sys, prompt, max_tokens: "Here is your critique: NOT VALID JSON AT ALL")
    verdict = critic.evaluate("task", "report")
    assert verdict["passed"] is False
    assert verdict["score"] == 0
    assert "failing safely" in verdict["feedback"]
    print("✔ critic fails safe on malformed JSON")


def test_json_parsing_markdown_blocks():
    from core.meta_planner import _parse_json as parse_plan
    from core.critic import _parse_json as parse_critic

    block = "```json\n{\"agents\": [{\"id\": \"a\", \"role\": \"A\"}]}\n```"
    parsed = parse_plan(block)
    assert parsed and "agents" in parsed

    critic_block = "```json\n{\"passed\": true, \"score\": 9, \"feedback\": \"Good\"}\n```"
    parsed_c = parse_critic(critic_block)
    assert parsed_c and parsed_c["passed"] is True
    print("✔ markdown code block parser extracts JSON cleanly")


if __name__ == "__main__":
    test_plan_has_valid_dependency_structure()
    test_graph_builds_and_runs()
    test_critic_returns_structured_verdict()
    print("\nAll tests passed.")
