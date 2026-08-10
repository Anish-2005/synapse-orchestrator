"""
Thin LLM wrapper. Uses the Groq API if GROQ_API_KEY is set, otherwise falls
back to a deterministic mock so the whole orchestrator is runnable, testable,
and demo-able for $0.

Single point of contact: call_llm(system, prompt, max_tokens) -> str.
Swap providers here if needed; nothing downstream changes.
"""
from __future__ import annotations

import hashlib
import json
import os
import random
import threading
import time
from typing import Any, Dict, List, Optional

USE_MOCK = not bool(os.environ.get("GROQ_API_KEY"))
MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")

if not USE_MOCK:
    import groq

    _client = groq.Groq(api_key=os.environ["GROQ_API_KEY"])

# --- usage tracking -------------------------------------------------------
# call_llm appends a usage record per real (non-mock) call to whichever sink
# is currently bound. The worker sets a fresh list around one orchestration run
# and reads it afterwards to compute per-run token/cost. A single worker
# executes one run at a time, so a module-level sink is safe here.
_usage_lock = threading.Lock()
_usage_sink: Optional[List[Dict[str, Any]]] = None


def set_usage_sink(sink: Optional[List[Dict[str, Any]]]) -> None:
    global _usage_sink
    _usage_sink = sink


def get_usage_sink() -> Optional[List[Dict[str, Any]]]:
    return _usage_sink


def _record_usage(model: str, usage: Any) -> None:
    with _usage_lock:
        if _usage_sink is not None:
            _usage_sink.append(
                {
                    "model": model,
                    "prompt_tokens": getattr(usage, "prompt_tokens", 0) or 0,
                    "completion_tokens": getattr(usage, "completion_tokens", 0) or 0,
                    "total_tokens": getattr(usage, "total_tokens", 0) or 0,
                }
            )


# --- mock state ------------------------------------------------------------
# The mock critic needs cross-call memory (first evaluation fails, the next one
# passes) to exercise the re-architecture loop. It is per-process state, reset
# at the start of each orchestration run so every run deterministically shows
# the reject -> re-architect -> accept cycle.
_mock_lock = threading.Lock()
_mock_critic_calls = {"count": 0}


def reset_mock_state() -> None:
    """Reset the mock's cross-call memory. Called at the start of each run."""
    with _mock_lock:
        _mock_critic_calls["count"] = 0


# --- retry/backoff ----------------------------------------------------------
MAX_RETRIES = 5
BASE_BACKOFF = 1.5  # seconds; Groq rate limits are per-minute token windows


def _should_retry(exc: Exception) -> bool:
    # groq raises groq.APIStatusError for 4xx/5xx
    status = getattr(exc, "status_code", None) or getattr(exc, "status", None)
    if status is None:
        return False
    return status in (429, 500, 502, 503, 504)


def _backoff(attempt: int, retry_after: Optional[float]) -> float:
    if retry_after:
        return float(retry_after)
    return BASE_BACKOFF * (2 ** (attempt - 1)) + random.uniform(0, 0.5)


def call_llm(system: str, prompt: str, max_tokens: int = 1000) -> str:
    """Single point of contact with the model. Swap providers here if needed."""
    if USE_MOCK:
        return _mock_response(system, prompt)

    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": prompt},
    ]

    last_exc: Optional[Exception] = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = _client.chat.completions.create(
                model=MODEL,
                max_tokens=max_tokens,
                messages=messages,
            )
            if resp.usage is not None:
                _record_usage(MODEL, resp.usage)
            return resp.choices[0].message.content or ""
        except Exception as exc:  # noqa: BLE001 - provider can throw many shapes of error
            if not _should_retry(exc) or attempt == MAX_RETRIES:
                raise
            last_exc = exc
            wait = _backoff(attempt, getattr(exc, "retry_after", None))
            time.sleep(wait)

    raise RuntimeError(f"LLM call failed after {MAX_RETRIES} attempts: {last_exc}")


# --- mock ------------------------------------------------------------------
def _mock_response(system: str, prompt: str) -> str:
    """
    Deterministic offline stand-in. Good enough to exercise the full
    orchestration logic (planning, branching, re-architecture, critique)
    without hitting a real API.
    """
    seed = hashlib.sha256((system + prompt).encode()).hexdigest()[:6]

    if "meta-planner" in system.lower():
        if "FEEDBACK" in prompt:
            # Redesigned team after a rejection: adds a specialist + a verification step.
            return json.dumps({
                "reasoning": "Mock re-plan: added a dedicated financial modeler and a "
                             "verification pass in response to critic feedback.",
                "agents": [
                    {"id": "market_scan", "role": "Market Scanner",
                     "system_prompt": "You scan for market context and competitors.",
                     "depends_on": []},
                    {"id": "risk_analyst", "role": "Risk Analyst",
                     "system_prompt": "You assess risks and unknowns.",
                     "depends_on": []},
                    {"id": "financial_modeler", "role": "Financial Modeler",
                     "system_prompt": "You model costs, revenue impact, and payback timelines.",
                     "depends_on": []},
                    {"id": "verifier", "role": "Verification Agent",
                     "system_prompt": "You cross-check the other agents' findings for consistency.",
                     "depends_on": ["market_scan", "risk_analyst", "financial_modeler"]},
                ]
            })
        return json.dumps({
            "reasoning": "Mock plan: task decomposed into two independent specialists "
                         "converging into a synthesis step.",
            "agents": [
                {"id": "market_scan", "role": "Market Scanner",
                 "system_prompt": "You scan for market context and competitors.",
                 "depends_on": []},
                {"id": "risk_analyst", "role": "Risk Analyst",
                 "system_prompt": "You assess risks and unknowns.",
                 "depends_on": []},
            ]
        })

    if "critic" in system.lower():
        with _mock_lock:
            _mock_critic_calls["count"] += 1
            count = _mock_critic_calls["count"]
        if count == 1:
            return json.dumps({
                "passed": False,
                "score": 4,
                "feedback": "Mock critic: no financial/cost modeling was included, and "
                             "nothing cross-checks the two specialists against each other. "
                             "Add a financial modeler and a verification agent."
            })
        return json.dumps({
            "passed": True,
            "score": 8,
            "feedback": "Mock critic: coverage now includes market, risk, financials, and cross-verification."
        })

    return f"[mock-{seed}] Response for: {prompt[:80]}..."
