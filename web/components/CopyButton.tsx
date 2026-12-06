"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "./icons";

interface CopyButtonProps {
  text: string;
  label?: string;
  title?: string;
}

export function CopyButton({ text, label = "Copy", title = "Copy to clipboard" }: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "error" | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("error");
    }
    setTimeout(() => setResult(null), 2200);
  };

  return (
    <button type="button" className="btn ghost small" onClick={copy} title={title}>
      {result === "copied" ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />}
      <span aria-live="polite">{result === "copied" ? "Copied" : result === "error" ? "Copy failed" : label}</span>
    </button>
  );
}
