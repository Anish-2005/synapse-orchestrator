"use client";

import { useEffect } from "react";
import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log unexpected client-side errors
    console.error("Unhandled client error caught by boundary:", error);
  }, [error]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "70vh",
        textAlign: "center",
        padding: "2rem",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "var(--r-md)",
          background: "var(--red-soft)",
          border: "1px solid var(--red)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.5rem",
          marginBottom: "1.25rem",
        }}
      >
        ⚠️
      </div>
      <h1
        style={{
          fontSize: "1.75rem",
          fontWeight: 600,
          letterSpacing: "-0.02em",
          margin: "0 0 0.5rem 0",
        }}
      >
        Something went wrong
      </h1>
      <p
        style={{
          color: "var(--text-dim)",
          maxWidth: 460,
          margin: "0 0 1.75rem 0",
          fontSize: "0.95rem",
          lineHeight: 1.5,
        }}
      >
        {error.message || "An unexpected error occurred while processing this request."}
      </p>
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button
          onClick={reset}
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.6rem 1.25rem",
            borderRadius: "var(--r-sm)",
            background: "var(--grad)",
            border: "none",
            color: "#fff",
            fontSize: "0.875rem",
            fontWeight: 500,
            cursor: "pointer",
            transition: "opacity var(--d-fast) var(--ease)",
          }}
        >
          Try Again
        </button>
        <Link
          href="/runs"
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.6rem 1.25rem",
            borderRadius: "var(--r-sm)",
            background: "var(--surface-2)",
            border: "1px solid var(--border)",
            color: "var(--text)",
            fontSize: "0.875rem",
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
