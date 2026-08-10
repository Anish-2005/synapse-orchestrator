"""
The outer control loop. This is where "self-architecting" actually happens:

  1. Meta-Planner designs a team + topology for the task.
  2. Agent Factory compiles that plan into a real LangGraph graph and runs it.
  3. Critic scores the result.
  4. If it fails, the Critic's feedback goes back to the Meta-Planner, which
     REDESIGNS the team (different agents / dependencies) -- not a retry with
     the same graph. Agent Factory rebuilds a NEW graph for the next pass.

Each iteration's full trace (including the plan itself) is recorded so
visualize_trace.py can render how the architecture evolved.
"""
import json
import time
from rich.console import Console
from rich.panel import Panel

from . import meta_planner, critic, agent_factory
from .state import SwarmState

console = Console()


def run(task: str, max_iterations: int = 3, trace_path: str = "trace.json"):
    feedback = None
    full_history = []

    for iteration in range(1, max_iterations + 1):
        console.print(Panel(f"[bold cyan]Iteration {iteration}[/bold cyan]: designing agent team..."))

        plan = meta_planner.generate_plan(task, feedback)
        console.print(f"[dim]Reasoning:[/dim] {plan.get('reasoning', '')}")
        for a in plan["agents"]:
            deps = f" <- {a['depends_on']}" if a.get("depends_on") else " (parallel start)"
            console.print(f"  • [green]{a['id']}[/green] ({a['role']}){deps}")

        graph = agent_factory.build_graph(plan)

        state: SwarmState = {"task": task, "agent_outputs": {}, "plan": plan, "trace": []}
        result = graph.invoke(state)

        report = result.get("final_report", "")
        console.print(Panel(report, title="Synthesized Report", border_style="blue"))

        verdict = critic.evaluate(task, report)
        console.print(f"[bold]Critic:[/bold] passed={verdict['passed']} score={verdict.get('score')} — {verdict['feedback']}")

        full_history.append({
            "iteration": iteration,
            "plan": plan,
            "trace": result.get("trace", []),
            "report": report,
            "verdict": verdict,
            "timestamp": time.time(),
        })

        if verdict.get("passed"):
            console.print("[bold green]✔ Accepted.[/bold green]")
            break

        feedback = verdict.get("feedback", "")
        console.print("[bold yellow]✘ Rejected — re-architecting agent team for next iteration...[/bold yellow]\n")
    else:
        console.print("[bold red]Max iterations reached without a passing report.[/bold red]")

    with open(trace_path, "w") as f:
        json.dump({"task": task, "history": full_history}, f, indent=2)
    console.print(f"\n[dim]Full trace written to {trace_path}[/dim]")

    return full_history
