import type { Plan, SynapseEvent } from "@/lib/types";

export type AgentStatus = "pending" | "running" | "done" | "failed";

export function planFor(events: SynapseEvent[], iteration: number): Plan | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.type === "plan.generated" && (e.payload.iteration ?? 1) === iteration) {
      return (e.payload.plan as Plan) ?? null;
    }
  }
  return null;
}

export function statusesFor(events: SynapseEvent[], iteration: number): Record<string, AgentStatus> {
  const map: Record<string, AgentStatus> = {};
  for (const e of events) {
    if ((e.payload.iteration ?? 1) !== iteration) continue;
    switch (e.type) {
      case "agent.started":
        map[e.payload.agent_id as string] = "running";
        break;
      case "agent.finished":
        map[e.payload.agent_id as string] = "done";
        break;
      case "agent.failed":
        map[e.payload.agent_id as string] = "failed";
        break;
      case "synthesis.started":
        map["synthesis"] = "running";
        break;
      case "synthesis.completed":
        map["synthesis"] = "done";
        break;
      default:
        break;
    }
  }
  return map;
}
