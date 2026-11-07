"use client";

import { useEffect, useState } from "react";

export function ThemeToggle({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("synapse-theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      setTheme("light");
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, []);

  const toggle = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("synapse-theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  const sunIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );

  const moonIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );

  if (!mounted) {
    if (compact) {
      return (
        <button
          type="button"
          className={`btn-icon ${className || ""}`}
          disabled
          aria-label="Theme toggle"
        >
          <span style={{ display: "inline-block", width: 14, height: 14 }} />
        </button>
      );
    }
    return (
      <button
        type="button"
        className={`btn ghost small ${className || ""}`}
        style={{ width: "100%", justifyContent: "space-between" }}
        disabled
      >
        <span>Theme</span>
        <span>…</span>
      </button>
    );
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        className={`btn-icon ${className || ""}`}
        title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      >
        {theme === "light" ? sunIcon : moonIcon}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`btn ghost small ${className || ""}`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px 10px",
        borderRadius: "var(--r-sm)",
        fontSize: "12px",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {theme === "light" ? (
          <>
            {sunIcon}
            <span>Light mode</span>
          </>
        ) : (
          <>
            {moonIcon}
            <span>Dark mode</span>
          </>
        )}
      </span>
      <span
        className="mono"
        style={{
          fontSize: "10px",
          background: "var(--surface-3)",
          padding: "1px 6px",
          borderRadius: "3px",
          color: "var(--muted)",
        }}
      >
        {theme === "light" ? "Default" : "Active"}
      </span>
    </button>
  );
}
