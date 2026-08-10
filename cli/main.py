"""
Synapse — a self-architecting multi-agent orchestrator (CLI mode).

Usage:
    python -m cli.main "your task here" [--iterations N]

Subscribes to the orchestrator's event stream and renders it with rich,
then writes trace.json for visualize_trace.py.
"""
from __future__ import annotations

import argparse
import json
import sys
import time

from rich.console import Console
from rich.panel import Panel

from core.orchestrator import run
from core import events as ev

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except (AttributeError, OSError):
    pass

console = Console()


def _handle_event(event_type: str, payload: dict) -> None:
    iteration = payload.get("iteration")

    if event_type == ev.RUN_STARTED:
        console.print(
            Panel(
                f"Task: {payload['task']}\nMax iterations: {payload['max_iterations']}",
                title="[bold cyan]Synapse — orchestrating[/bold cyan]",
            )
        )
    elif event_type == ev.ITERATION_STARTED:
        console.print(Panel(f"[bold cyan]Iteration {iteration}[/bold cyan]: designing agent team..."))
    elif event_type == ev.PLAN_GENERATED:
        plan = payload["plan"]
        console.print(f"[dim]Reasoning:[/dim] {plan.get('reasoning', '')}")
        for a in plan["agents"]:
            deps = f" <- {a['depends_on']}" if a.get("depends_on") else " (parallel start)"
            console.print(f"  • [green]{a['id']}[/green] ({a['role']}){deps}")
    elif event_type == ev.AGENT_STARTED:
        console.print(f"  > [cyan]{payload['agent_id']}[/cyan] ({payload['role']}) started...")
    elif event_type == ev.AGENT_FINISHED:
        preview = payload.get("output_preview", "")[:80]
        console.print(f"  ✓ [cyan]{payload['agent_id']}[/cyan] finished — {preview}")
    elif event_type == ev.SYNTHESIS_COMPLETED:
        console.print(Panel(payload["report"], title="Synthesized Report", border_style="blue"))
    elif event_type == ev.CRITIC_VERDICT:
        console.print(
            f"[bold]Critic:[/bold] passed={payload['passed']} score={payload.get('score')} "
            f"— {payload['feedback']}"
        )
    elif event_type == ev.ITERATION_COMPLETED:
        if payload.get("accepted"):
            console.print("[bold green]✔ Accepted.[/bold green]")
        else:
            console.print("[bold yellow]✘ Rejected.[/bold yellow]")
    elif event_type == ev.REARCHITECTING:
        console.print("[bold yellow]✘ Rejected — re-architecting agent team for next iteration...[/bold yellow]\n")
    elif event_type == ev.RUN_FAILED:
        console.print(f"[bold red]Run failed:[/bold red] {payload.get('error')}")
    elif event_type == ev.RUN_COMPLETED:
        if payload.get("accepted"):
            console.print(f"[bold green]✔ Accepted after {payload['iterations_completed']} iteration(s).[/bold green]")
        else:
            console.print("[bold red]Max iterations reached without a passing report.[/bold red]")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("task", type=str, help="The task for the agent swarm to accomplish")
    parser.add_argument("--iterations", type=int, default=3)
    parser.add_argument("--trace", type=str, default="trace.json", help="Where to write the trace JSON")
    parser.add_argument("--json", action="store_true", help="Print raw events as JSON lines instead of rich output")
    args = parser.parse_args(argv)

    if args.json:
        def sink(event_type: str, payload: dict) -> None:
            sys.stdout.write(json.dumps({"type": event_type, "payload": payload}) + "\n")
            sys.stdout.flush()
    else:
        sink = _handle_event

    t0 = time.time()
    history = run(
        args.task,
        max_iterations=args.iterations,
        trace_path=args.trace,
        on_event=sink,
        run_id="cli",
    )
    elapsed = time.time() - t0
    console.print(f"\n[dim]Full trace written to {args.trace} ({len(history)} iteration(s), {elapsed:.1f}s)[/dim]")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
