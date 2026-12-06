"use client";

import { useState } from "react";
import { clientFetch } from "@/lib/client";
import { IconDownload } from "./icons";

export function ExportTraceButton({ id }: { id: string }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(false);

  const download = async () => {
    setDownloading(true);
    setError(false);
    try {
      const data = await clientFetch<object>(`/api/v1/runs/${id}/export`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `synapse-run-${id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      className="btn ghost small"
      onClick={download}
      disabled={downloading}
      title="Download full JSON execution trace"
    >
      <IconDownload width={15} height={15} />
      <span aria-live="polite">{downloading ? "Exporting…" : error ? "Retry export" : "Export trace"}</span>
    </button>
  );
}
