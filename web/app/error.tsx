"use client";

import { useEffect } from "react";
import Link from "next/link";

import { IconAlert, IconRefresh } from "@/components/icons";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Workspace error:", error);
  }, [error]);

  return (
    <section className="terminal-state" aria-labelledby="error-title">
      <span className="empty-icon"><IconAlert /></span>
      <h1 id="error-title">Something went wrong</h1>
      <p>Synapse couldn’t load this page. Try again or return to your runs.</p>
      <div className="toolbar">
        <button type="button" className="btn primary" onClick={reset}><IconRefresh width={15} height={15} /> Try again</button>
        <Link href="/runs" className="btn">Back to runs</Link>
      </div>
    </section>
  );
}
