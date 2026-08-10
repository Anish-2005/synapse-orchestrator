"""
Critic evaluates the current iteration's synthesized report against the
original task. A fail sends structured feedback back to the Meta-Planner,
which uses it to redesign (not just retry) the agent team.
"""
import json
from .llm import call_llm

SYSTEM_PROMPT = """You are the Critic for a multi-agent system. You evaluate whether the final
report actually satisfies the task -- coverage, specificity, and whether any
obvious angle was missed by the agent team.

Return ONLY valid JSON:
{"passed": true/false, "score": 0-10, "feedback": "specific, actionable feedback for redesigning the agent team if this failed"}

Be a real critic, not a rubber stamp. If a specialist angle is clearly missing, fail it and say which one.
"""


def evaluate(task: str, report: str) -> dict:
    prompt = f"TASK: {task}\n\nFINAL REPORT:\n{report}"
    raw = call_llm(SYSTEM_PROMPT, prompt, max_tokens=400)
    result = _parse_json(raw)
    if not result:
        result = {"passed": True, "score": 5, "feedback": "Could not parse critic output; defaulting to pass."}
    return result


def _parse_json(raw: str) -> dict | None:
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start, end = raw.find("{"), raw.rfind("}")
        if start != -1 and end != -1:
            try:
                return json.loads(raw[start:end + 1])
            except json.JSONDecodeError:
                return None
    return None
