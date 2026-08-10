"use client";

import { useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import type { Plan, SynapseEvent } from "@/lib/types";

export type AgentStatus = "pending" | "running" | "done" | "failed";

type AgentNodeData = { label: string; status: AgentStatus; synth?: boolean };

function AgentNode({ data }: NodeProps) {
  const { label, status, synth } = data as AgentNodeData;
  return (
    <div className={`agent-node status-${status} ${synth ? "synth" : ""}`}>
      <Handle type="target" position={Position.Left} />
      <div className="agent-node-label">{label}</div>
      {synth && <div className="agent-node-sub">synthesis</div>}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { agent: AgentNode };

const X_SPACING = 240;
const Y_SPACING = 120;

function layOut(plan: Plan | null, statuses: Record<string, AgentStatus>): { nodes: Node[]; edges: Edge[] } {
  if (!plan || plan.agents.length === 0) return { nodes: [], edges: [] };

  const agents = plan.agents;
  const ids = new Set(agents.map((a) => a.id));
  const deps: Record<string, string[]> = {};
  for (const a of agents) deps[a.id] = (a.depends_on ?? []).filter((d) => ids.has(d));

  const layer: Record<string, number> = {};
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of agents) {
      const d = deps[a.id];
      const target = d.length === 0 ? 0 : Math.max(...d.map((x) => layer[x] ?? 0)) + 1;
      if ((layer[a.id] ?? -1) !== target) {
        layer[a.id] = target;
        changed = true;
      }
    }
  }

  const maxLayer = Math.max(0, ...Object.values(layer));
  const synthLayer = maxLayer + 1;

  const groups: Record<number, string[]> = {};
  for (const a of agents) (groups[layer[a.id]] ??= []).push(a.id);

  const terminal = new Set(agents.map((a) => a.id));
  for (const a of agents) for (const dep of deps[a.id]) terminal.delete(dep);

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  for (const a of agents) {
    const col = groups[layer[a.id]] ?? [];
    const idx = col.indexOf(a.id);
    const y = (idx - (col.length - 1) / 2) * Y_SPACING;
    nodes.push({
      id: a.id,
      type: "agent",
      position: { x: layer[a.id] * X_SPACING, y },
      data: { label: a.role, status: statuses[a.id] ?? "pending" },
    });
    for (const dep of deps[a.id]) {
      edges.push({ id: `${dep}->${a.id}`, source: dep, target: a.id, animated: true });
    }
  }

  nodes.push({
    id: "synthesis",
    type: "agent",
    position: { x: synthLayer * X_SPACING, y: 0 },
    data: { label: "Synthesizer", status: statuses["synthesis"] ?? "pending", synth: true },
  });
  for (const tid of terminal) {
    edges.push({ id: `${tid}->synthesis`, source: tid, target: "synthesis", animated: true });
  }

  return { nodes, edges };
}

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

export function RunGraph({ plan, statuses }: { plan: Plan | null; statuses: Record<string, AgentStatus> }) {
  const { nodes, edges } = useMemo(() => layOut(plan, statuses), [plan, statuses]);
  return (
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView>
      <Background gap={24} color="#1b2431" />
      <Controls showInteractive={false} />
      <MiniMap nodeColor={(n) => (n.id === "synthesis" ? "#f5a623" : "#22d3ee")} />
    </ReactFlow>
  );
}
