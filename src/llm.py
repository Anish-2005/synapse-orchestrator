"""
Thin LLM wrapper. Uses the real Anthropic API if ANTHROPIC_API_KEY is set,
otherwise falls back to a deterministic mock so the whole orchestrator is
runnable, testable, and demo-able for $0.
"""
import os
import json
import hashlib

USE_MOCK = os.environ.get("ANTHROPIC_API_KEY") is None

if not USE_MOCK:
    import anthropic
    _client = anthropic.Anthropic()

MODEL = "claude-sonnet-4-5-20250929"

_mock_critic_calls = {"count": 0}


def call_llm(system: str, prompt: str, max_tokens: int = 1000) -> str:
    """Single point of contact with the model. Swap providers here if needed."""
    if USE_MOCK:
        return _mock_response(system, prompt)

    resp = _client.messages.create(
        model=MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": prompt}],
    )
    return "".join(block.text for block in resp.content if block.type == "text")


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
        _mock_critic_calls["count"] += 1
        if _mock_critic_calls["count"] == 1:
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
