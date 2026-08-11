"use client";

import { useState } from "react";

import { IconCheck, IconCopy } from "./icons";

export function RunIdCopy({ id }: { id: string }) {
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
