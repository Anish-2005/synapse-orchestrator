"""
Reads trace.json and renders a self-contained HTML page showing the agent
graph Synapse designed for each iteration, laid out schematic/blueprint-style,
with the synthesized report and critic verdict alongside.

Usage: python visualize_trace.py [trace.json] [out.html]
"""
import json
import sys


def node_positions(agents):
    """Simple layered layout: agents with no deps in column 0, others by dep depth."""
    depth = {}

    def get_depth(aid, lookup, seen=None):
        seen = seen or set()
        if aid in depth:
            return depth[aid]
        if aid in seen:
            return 0
        seen.add(aid)
        deps = lookup[aid].get("depends_on", [])
        d = 0 if not deps else 1 + max(get_depth(x, lookup, seen) for x in deps if x in lookup)
        depth[aid] = d
        return d

    lookup = {a["id"]: a for a in agents}
    for a in agents:
        get_depth(a["id"], lookup)

    layers = {}
    for a in agents:
        layers.setdefault(depth[a["id"]], []).append(a["id"])

    positions = {}
    col_w, row_h = 220, 110
    for layer, ids in layers.items():
        for i, aid in enumerate(ids):
            positions[aid] = {"x": 60 + layer * col_w, "y": 60 + i * row_h}
    max_layer = max(layers.keys()) if layers else 0
    width = 60 + (max_layer + 1) * col_w + 160
    height = 60 + max(len(v) for v in layers.values()) * row_h + 60
    return positions, width, height


def render_svg(plan, passed):
    agents = plan["agents"]
    positions, width, height = node_positions(agents)
    accent = "var(--pass)" if passed else "var(--fail)"

    edges = []
    for a in agents:
        for dep in a.get("depends_on", []):
            if dep in positions:
                x1, y1 = positions[dep]["x"] + 150, positions[dep]["y"] + 24
                x2, y2 = positions[a["id"]]["x"], positions[a["id"]]["y"] + 24
                mx = (x1 + x2) / 2
                edges.append(
                    f'<path d="M{x1},{y1} C{mx},{y1} {mx},{y2} {x2},{y2}" '
                    f'class="edge" />'
                )

    nodes = []
    for a in agents:
        p = positions[a["id"]]
        nodes.append(f'''
        <g class="node" transform="translate({p['x']},{p['y']})">
          <rect width="150" height="48" rx="4" class="node-rect" />
          <text x="10" y="19" class="node-role">{a['role']}</text>
          <text x="10" y="35" class="node-id">{a['id']}</text>
        </g>''')

    return f'''<svg viewBox="0 0 {width} {height}" width="100%" height="{height}" style="--edge-color:{accent}">
      <g class="edges">{''.join(edges)}</g>
      <g class="nodes">{''.join(nodes)}</g>
    </svg>'''


def build_html(data):
    task = data["task"]
    history = data["history"]

    tabs, panels = [], []
    for h in history:
        it = h["iteration"]
        passed = h["verdict"].get("passed")
        status_label = "ACCEPTED" if passed else "REWIRING"
        status_class = "pass" if passed else "fail"

        tabs.append(
            f'<button class="tab {status_class}" data-tab="{it}">'
            f'<span class="tab-rev">REV.{it:02d}</span>'
            f'<span class="tab-status">{status_label}</span></button>'
        )

        agent_rows = "".join(
            f'<div class="agent-row"><span class="dot"></span>'
            f'<span class="agent-role">{a["role"]}</span>'
            f'<span class="agent-id">{a["id"]}</span></div>'
            for a in h["plan"]["agents"]
        )

        panels.append(f'''
        <section class="panel {status_class}" id="panel-{it}">
          <div class="grid">
            <div class="col-graph">
              <div class="label">architecture — designed at runtime</div>
              <div class="graph-frame">{render_svg(h["plan"], passed)}</div>
              <div class="reasoning">{h["plan"].get("reasoning", "")}</div>
            </div>
            <div class="col-detail">
              <div class="label">agent team</div>
              <div class="agent-list">{agent_rows}</div>
              <div class="label">critic verdict</div>
              <div class="verdict {status_class}">
                <span class="score">{h["verdict"].get("score", "—")}/10</span>
                <span class="verdict-text">{h["verdict"].get("feedback", "")}</span>
              </div>
              <div class="label">synthesized report</div>
              <div class="report">{h["report"]}</div>
            </div>
          </div>
        </section>''')

    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Synapse — orchestration trace</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Inter:wght@400;500;600&display=swap');

:root {{
  --bg: #0a0d10;
  --grid: #141a20;
  --panel: #10151a;
  --border: #212a32;
  --text: #dfe7ee;
  --muted: #7c8b99;
  --pass: #45e0c4;
  --fail: #ffb84d;
}}

* {{ box-sizing: border-box; }}
body {{
  margin: 0;
  background: var(--bg);
  background-image:
    linear-gradient(var(--grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 32px 32px;
  color: var(--text);
  font-family: 'Inter', sans-serif;
}}

header {{
  padding: 40px 48px 24px;
  border-bottom: 1px solid var(--border);
}}
.eyebrow {{
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
  color: var(--pass);
  text-transform: uppercase;
}}
h1 {{
  font-family: 'JetBrains Mono', monospace;
  font-size: 26px;
  font-weight: 700;
  margin: 8px 0 4px;
  letter-spacing: -0.01em;
}}
.task {{
  color: var(--muted);
  font-size: 15px;
  max-width: 720px;
}}

.tabs {{
  display: flex;
  gap: 2px;
  padding: 0 48px;
  margin-top: 20px;
}}
.tab {{
  font-family: 'JetBrains Mono', monospace;
  background: var(--panel);
  border: 1px solid var(--border);
  border-bottom: none;
  color: var(--muted);
  padding: 10px 18px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
}}
.tab-rev {{ font-weight: 700; color: var(--text); }}
.tab.active {{ border-color: var(--pass); }}
.tab.fail.active {{ border-color: var(--fail); }}
.tab-status {{ letter-spacing: 0.08em; }}
.tab.pass .tab-status {{ color: var(--pass); }}
.tab.fail .tab-status {{ color: var(--fail); }}

.panel {{
  display: none;
  padding: 32px 48px 60px;
  border-top: 1px solid var(--border);
}}
.panel.visible {{ display: block; }}
.grid {{
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 32px;
}}
.label {{
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 20px 0 10px;
}}
.label:first-child {{ margin-top: 0; }}

.graph-frame {{
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px;
  overflow-x: auto;
}}
.node-rect {{ fill: #161d24; stroke: var(--edge-color); stroke-width: 1.2; }}
.node-role {{ font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 600; fill: var(--text); }}
.node-id {{ font-family: 'JetBrains Mono', monospace; font-size: 9px; fill: var(--muted); }}
.edge {{ fill: none; stroke: var(--edge-color); stroke-width: 1.4; stroke-dasharray: 4 3; opacity: 0.7; }}

.reasoning {{
  margin-top: 14px;
  font-size: 13px;
  color: var(--muted);
  font-style: italic;
  line-height: 1.5;
}}

.agent-list {{ display: flex; flex-direction: column; gap: 8px; }}
.agent-row {{
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 13px;
  padding: 6px 10px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 4px;
}}
.dot {{ width: 6px; height: 6px; border-radius: 50%; background: var(--pass); flex-shrink: 0; }}
.agent-id {{ font-family: 'JetBrains Mono', monospace; color: var(--muted); font-size: 11px; margin-left: auto; }}

.verdict {{
  display: flex;
  gap: 12px;
  align-items: baseline;
  padding: 12px 14px;
  border-radius: 4px;
  background: var(--panel);
  border: 1px solid var(--border);
  font-size: 13px;
}}
.score {{ font-family: 'JetBrains Mono', monospace; font-weight: 700; }}
.verdict.pass .score {{ color: var(--pass); }}
.verdict.fail .score {{ color: var(--fail); }}
.verdict-text {{ color: var(--muted); line-height: 1.5; }}

.report {{
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--text);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 16px;
  white-space: pre-wrap;
  max-height: 340px;
  overflow-y: auto;
}}

@media (max-width: 900px) {{
  .grid {{ grid-template-columns: 1fr; }}
  header, .tabs, .panel {{ padding-left: 20px; padding-right: 20px; }}
}}
</style>
</head>
<body>

<header>
  <div class="eyebrow">Synapse — self-architecting multi-agent orchestrator</div>
  <h1>Orchestration trace</h1>
  <div class="task">{task}</div>
</header>

<div class="tabs">{''.join(tabs)}</div>
{''.join(panels)}

<script>
document.querySelectorAll('.tab').forEach(tab => {{
  tab.addEventListener('click', () => {{
    const id = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('visible'));
    tab.classList.add('active');
    document.getElementById('panel-' + id).classList.add('visible');
  }});
}});
document.querySelector('.tab').click();
</script>
</body>
</html>'''


if __name__ == "__main__":
    trace_path = sys.argv[1] if len(sys.argv) > 1 else "trace.json"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "trace.html"

    with open(trace_path) as f:
        data = json.load(f)

    html = build_html(data)
    with open(out_path, "w") as f:
        f.write(html)
    print(f"Wrote {out_path}")
