"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "./icons";

interface CopyButtonProps {
  text: string;
  label?: string;
  title?: string;
}

export function CopyButton({ text, label = "Copy", title = "Copy to clipboard" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <button
      type="button"
      className="btn ghost small"
      onClick={copy}
      title={title}
      style={{ fontSize: "0.78rem", padding: "0.25rem 0.6rem" }}
    >
      {copied ? (
        <>
          <IconCheck width={13} height={13} />
          <span>Copied!</span>
        </>
      ) : (
        <>
          <IconCopy width={13} height={13} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
