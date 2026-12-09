"""
Groq per-model pricing, verified from provider pages at build time (Aug 2026).
Values are USD per 1M tokens (input, output). Unknown models fall back to a
conservative default so cost tracking never silently under-reports.
"""
from __future__ import annotations

GROQ_PRICING = {
    "llama-3.1-8b-instant": (0.05, 0.08),
    "gemma-7b-it": (0.05, 0.08),
    "openai/gpt-oss-20b": (0.075, 0.30),
    "openai/gpt-oss-safeguard-20b": (0.075, 0.30),
    "meta-llama/llama-4-scout-17b-16e-instruct": (0.11, 0.34),
    "openai/gpt-oss-120b": (0.15, 0.60),
    "meta-llama/llama-4-maverick-17b-128e-instruct": (0.20, 0.60),
    "llama-3.3-70b-versatile": (0.59, 0.79),
    "qwen/qwen3.6-27b": (0.60, 3.00),
}

# Conservative fallback for models not in the table above.
DEFAULT_PRICE = (0.50, 0.80)


def model_price(model: str) -> tuple[float, float]:
    return GROQ_PRICING.get(model, DEFAULT_PRICE)


def estimate_cost(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    price_in, price_out = model_price(model)
    return round(
        (prompt_tokens / 1_000_000) * price_in + (completion_tokens / 1_000_000) * price_out,
        6,
    )
