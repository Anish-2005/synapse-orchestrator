import Link from "next/link";

export default function NotFound() {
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
          background: "var(--surface-2)",
          border: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.5rem",
          marginBottom: "1.25rem",
        }}
      >
        🔍
      </div>
      <h1
        style={{
          fontSize: "1.75rem",
          fontWeight: 600,
          letterSpacing: "-0.02em",
          margin: "0 0 0.5rem 0",
        }}
      >
        Page Not Found
      </h1>
      <p
        style={{
          color: "var(--text-dim)",
          maxWidth: 420,
          margin: "0 0 1.75rem 0",
          fontSize: "0.95rem",
          lineHeight: 1.5,
        }}
      >
        The resource or route you requested could not be found or may have been relocated.
      </p>
      <Link
        href="/runs"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.6rem 1.25rem",
          borderRadius: "var(--r-sm)",
          background: "var(--grad)",
          color: "#fff",
          fontSize: "0.875rem",
          fontWeight: 500,
          textDecoration: "none",
          transition: "opacity var(--d-fast) var(--ease)",
        }}
      >
        ← Back to Runs
      </Link>
    </div>
  );
}
