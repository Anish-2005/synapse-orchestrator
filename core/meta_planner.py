"""
The Meta-Planner is the core novelty of Synapse: it does not pick from a
fixed roster of agents. It looks at the task (and, on re-architecture passes,
the critic's feedback) and DESIGNS a bespoke agent team and dependency graph
for this specific task, as structured JSON that agent_factory turns into a
real LangGraph StateGraph.
"""
import json
from .llm import call_llm

SYSTEM_PROMPT = """You are the Meta-Planner for a multi-agent orchestration system.

Given a task, design a team of specialist agents to accomplish it. You are not
choosing from a fixed list -- invent the specialists this specific task needs.

Return ONLY valid JSON of this shape:
{
  "reasoning": "1-2 sentences on why this team/topology",
  "agents": [
    {
      "id": "short_snake_case_id",
      "role": "Human readable role name",
      "system_prompt": "System prompt defining this agent's expertise and job",
      "depends_on": ["id_of_agent_it_needs_output_from", ...]
    }
  ]
}

Rules:
- 2 to 5 agents. Prefer parallel (independent) agents over long chains.
- The LAST agent(s) in the dependency order should depend on the others and
  produce a synthesized result.
- If given FEEDBACK from a previous failed attempt, change the team: add a
  missing specialist, add a verification agent, or restructure dependencies.
  Do not just resubmit the same team.
"""


def generate_plan(task: str, feedback: str | None = None) -> dict:
    prompt = f"TASK: {task}"
    if feedback:
        prompt += f"\n\nFEEDBACK FROM PREVIOUS ATTEMPT (you must change the team):\n{feedback}"

    raw = call_llm(SYSTEM_PROMPT, prompt, max_tokens=1200)
    plan = _parse_json(raw)

    if not plan or "agents" not in plan or not plan["agents"]:
        plan = _fallback_plan()

    return plan


def _parse_json(raw: str) -> dict | None:
    raw = raw.strip()
    if raw.startswith("```"):
        lines = raw.splitlines()
        if len(lines) >= 2 and lines[-1].strip().startswith("```"):
            raw = "\n".join(lines[1:-1])
        else:
            raw = raw.strip("`")
            if "\n" in raw:
                raw = raw.split("\n", 1)[1]
    try:
        return json.loads(raw.strip())
    except json.JSONDecodeError:
        start, end = raw.find("{"), raw.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(raw[start:end + 1])
            except json.JSONDecodeError:
                return None
    return None


def _fallback_plan() -> dict:
    """Safety net if the LLM output can't be parsed -- keeps the system running."""
    return {
        "reasoning": "Fallback: generic single-pass analysis.",
        "agents": [
            {"id": "analyst", "role": "General Analyst",
             "system_prompt": "You analyze the task thoroughly and directly.",
             "depends_on": []}
        ]
    }
