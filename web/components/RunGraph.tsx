"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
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

import type { Plan } from "@/lib/types";
import type { AgentStatus } from "./graph-utils";

type AgentNodeData = { label: string; status: AgentStatus; synth?: boolean };

function AgentNode({ data }: NodeProps) {
  const { label, status, synth } = data as AgentNodeData;
  return (
    <div className={`agent-node status-${status} ${synth ? "synth" : ""}`}>
      <Handle type="target" position={Position.Left} />
      <div className="agent-node-label">{label}</div>
      <div className="agent-node-sub">
        {status === "done" ? "Complete" : status === "running" ? "Running" : status === "failed" ? "Failed" : "Waiting"}
      </div>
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
  for (let pass = 0; pass < agents.length && changed; pass++) {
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

  const isFlow = (id: string) => statuses[id] === "running";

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
      edges.push({ id: `${dep}->${a.id}`, source: dep, target: a.id, animated: isFlow(dep) });
    }
  }

  nodes.push({
    id: "synthesis",
    type: "agent",
    position: { x: synthLayer * X_SPACING, y: 0 },
    data: { label: "Synthesizer", status: statuses["synthesis"] ?? "pending", synth: true },
  });
  for (const tid of terminal) {
    edges.push({ id: `${tid}->synthesis`, source: tid, target: "synthesis", animated: isFlow(tid) });
  }

  return { nodes, edges };
}

export function RunGraph({ plan, statuses }: { plan: Plan | null; statuses: Record<string, AgentStatus> }) {
  const { nodes, edges } = useMemo(() => layOut(plan, statuses), [plan, statuses]);
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      minZoom={0.12}
      fitViewOptions={{ padding: 0.18, minZoom: 0.12, maxZoom: 1 }}
      nodesConnectable={false}
      nodesDraggable={false}
      defaultEdgeOptions={{ type: "smoothstep", markerEnd: { type: "arrowclosed", width: 12, height: 12 } }}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} color="var(--graph-dot)" />
      <Controls showInteractive={false} />
      <MiniMap
        pannable
        zoomable
        maskColor="var(--graph-mask)"
        nodeColor={(n) => (n.id === "synthesis" ? "var(--accent-solid)" : "var(--muted)")}
      />
    </ReactFlow>
  );
}
