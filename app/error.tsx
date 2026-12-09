"use client";

import { useEffect } from "react";
import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { IconAlert, IconRefresh } from "@/components/icons";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Workspace error:", error);
  }, [error]);

  return (
    <EmptyState layout="page" icon={<IconAlert />} title="Page couldn’t load" description="Try loading the page again or return to your runs.">
      <button type="button" className="btn primary" onClick={reset}><IconRefresh width={15} height={15} /> Try again</button>
      <Link href="/runs" className="btn">Back to runs</Link>
    </EmptyState>
  );
}
