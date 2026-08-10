"""
Turns a Meta-Planner's JSON plan into an executable LangGraph StateGraph,
built fresh at runtime for each iteration's specific topology.
"""
import time
from langgraph.graph import StateGraph, END, START
from .state import SwarmState
from .llm import call_llm


def _make_agent_node(agent_spec: dict):
    """Closure factory: each agent gets a node function bound to its own spec."""
    agent_id = agent_spec["id"]
    role = agent_spec["role"]
    system_prompt = agent_spec["system_prompt"]
    depends_on = agent_spec.get("depends_on", [])

    def node(state: SwarmState) -> SwarmState:
        outputs = state.get("agent_outputs", {})
        context = "\n\n".join(
            f"[{dep} output]: {outputs.get(dep, '')}" for dep in depends_on
        )
        prompt = f"TASK: {state['task']}"
        if context:
            prompt += f"\n\nCONTEXT FROM UPSTREAM AGENTS:\n{context}"

        result = call_llm(system_prompt, prompt, max_tokens=500)

        trace_entry = {
            "agent_id": agent_id,
            "role": role,
            "depends_on": depends_on,
            "output_preview": result[:160],
            "timestamp": time.time(),
        }

        # Return only this node's delta -- the Annotated reducers in SwarmState
        # merge it safely even when parallel branches write concurrently.
        return {"agent_outputs": {agent_id: result}, "trace": [trace_entry]}

    return node


def _synthesis_node(state: SwarmState) -> SwarmState:
    outputs = state.get("agent_outputs", {})
    combined = "\n\n".join(f"### {aid}\n{out}" for aid, out in outputs.items())
    system = "You synthesize multiple specialist agent outputs into one coherent, decision-useful report."
    prompt = f"TASK: {state['task']}\n\nSPECIALIST OUTPUTS:\n{combined}\n\nWrite the final synthesized report."
    report = call_llm(system, prompt, max_tokens=800)

    trace_entry = {"agent_id": "synthesizer", "role": "Synthesizer",
                    "depends_on": list(outputs.keys()),
                    "output_preview": report[:160], "timestamp": time.time()}

    return {"final_report": report, "trace": [trace_entry]}


def build_graph(plan: dict):
    """
    Constructs a StateGraph whose node/edge topology mirrors the plan's
    dependency structure -- independent agents run in parallel branches,
    dependent agents wait on their upstream nodes, all converge into synthesis.
    """
    graph = StateGraph(SwarmState)
    agents = plan["agents"]
    ids = {a["id"] for a in agents}

    for spec in agents:
        graph.add_node(spec["id"], _make_agent_node(spec))
    graph.add_node("synthesis", _synthesis_node)

    # wire dependency edges; agents with no deps start from START
    terminal_ids = set(ids)  # ids that nothing else depends on -> feed synthesis
    for spec in agents:
        deps = spec.get("depends_on", [])
        if not deps:
            graph.add_edge(START, spec["id"])
        else:
            for dep in deps:
                if dep in ids:
                    graph.add_edge(dep, spec["id"])
                    terminal_ids.discard(dep)

    for tid in terminal_ids:
        graph.add_edge(tid, "synthesis")

    graph.add_edge("synthesis", END)

    return graph.compile()
