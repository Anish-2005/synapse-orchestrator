"use client";

import Link from "next/link";
import { useState } from "react";

import { LiveRunView } from "@/components/LiveRunView";
import { PassedBadge, StatusBadge, formatCost, formatTokens, formatTs } from "@/components/StatusBadge";
import { IconArrowLeft, IconCheck, IconCopy, IconCpu, IconHash, IconCoins } from "@/components/icons";
import { fetchRun } from "@/lib/server";

export const dynamic = "force-dynamic";

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button className="btn ghost small" onClick={copy} title="Copy run ID">
      {copied ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />}
      <span className="mono">{id.slice(0, 8)}</span>
    </button>
  );
}

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await fetchRun(id);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">
            <Link href="/runs" className="back-link" style={{ color: "inherit", textDecoration: "none" }}>
              <IconArrowLeft width={13} height={13} /> Runs
            </Link>
          </div>
          <h1>{run.task}</h1>
        </div>
        <div className="toolbar">
          <CopyId id={run.id} />
        </div>
      </header>

      <section className="run-meta">
        <div className="meta-cell">
          <span className="meta-label">Status</span>
          <StatusBadge status={run.status} />
        </div>
        <div className="meta-cell">
          <span className="meta-label">Result</span>
          <PassedBadge passed={run.passed} />
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconCpu width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Model
          </span>
          <span className="meta-value">{run.model ?? "—"}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconHash width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Iterations
          </span>
          <span className="meta-value">
            {run.iterations_completed}
            <span className="muted">/{run.max_iterations}</span>
          </span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconHash width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Tokens
          </span>
          <span className="meta-value">{formatTokens(run.total_tokens)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <IconCoins width={12} height={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Cost
          </span>
          <span className="meta-value">{formatCost(run.total_cost)}</span>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Created</span>
          <span className="meta-value">{formatTs(run.created_at)}</span>
        </div>
      </section>

      {run.error && <div className="error card">{run.error}</div>}

      <LiveRunView run={run} />
    </div>
  );
}
