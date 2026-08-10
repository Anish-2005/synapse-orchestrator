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


if __name__ == "__main__":
    test_plan_has_valid_dependency_structure()
    test_graph_builds_and_runs()
    test_critic_returns_structured_verdict()
    print("\nAll tests passed.")
