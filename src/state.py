"""
Shared state (the 'blackboard') that flows through every dynamically-built graph.
"""
from typing import TypedDict, Dict, Any, List, Annotated


def _merge_dicts(a: Dict[str, Any], b: Dict[str, Any]) -> Dict[str, Any]:
    merged = dict(a)
    merged.update(b)
    return merged


def _merge_lists(a: List[Any], b: List[Any]) -> List[Any]:
    return a + b


class SwarmState(TypedDict, total=False):
    task: str                                                  # the user's original request
    agent_outputs: Annotated[Dict[str, str], _merge_dicts]     # agent_id -> that agent's output (parallel-safe merge)
    plan: Dict[str, Any]                                       # the current architecture (roles, deps)
    final_report: str                                          # synthesized output for this iteration
    trace: Annotated[List[Dict[str, Any]], _merge_lists]       # execution trace, parallel-safe append
