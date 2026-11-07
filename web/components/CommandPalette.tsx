"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { IconBolt, IconBuilding, IconChart, IconPlus, IconX } from "./icons";

interface CommandItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action: () => void;
  shortcut?: string;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  const commands: CommandItem[] = [
    {
      id: "new-run",
      title: "New Run",
      description: "Start a new multi-agent orchestration task",
      icon: <IconPlus width={16} height={16} />,
      action: () => {
        router.push("/runs");
        setOpen(false);
        setTimeout(() => {
          const el = document.getElementById("task-input");
          if (el) el.focus();
        }, 100);
      },
      shortcut: "N",
    },
    {
      id: "runs",
      title: "Runs",
      description: "View all orchestration history and real-time streams",
      icon: <IconBolt width={16} height={16} />,
      action: () => {
        router.push("/runs");
        setOpen(false);
      },
      shortcut: "G R",
    },
    {
      id: "usage",
      title: "Usage & Analytics",
      description: "Token counts, model breakdown, and organization costs",
      icon: <IconChart width={16} height={16} />,
      action: () => {
        router.push("/usage");
        setOpen(false);
      },
      shortcut: "G U",
    },
    {
      id: "org",
      title: "Organization",
      description: "Manage team members, rate limits, and API keys",
      icon: <IconBuilding width={16} height={16} />,
      action: () => {
        router.push("/org");
        setOpen(false);
      },
      shortcut: "G O",
    },
    {
      id: "api-docs",
      title: "OpenAPI Documentation",
      description: "Interactive Swagger UI for the FastAPI REST API",
      icon: <span style={{ fontSize: 13, fontWeight: 700 }}>API</span>,
      action: () => {
        window.open("http://127.0.0.1:8000/docs", "_blank");
        setOpen(false);
      },
    },
  ];

  const filtered = commands.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const handleNav = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (i + 1) % (filtered.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (i - 1 + (filtered.length || 1)) % (filtered.length || 1));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn ghost small"
        onClick={() => setOpen(true)}
        title="Open Command Palette (Ctrl+K)"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          width: "100%",
          padding: "0.45rem 0.75rem",
          borderRadius: "var(--r-sm)",
          background: "var(--surface-2)",
          border: "1px solid var(--border)",
          color: "var(--text-dim)",
          fontSize: "0.8rem",
          cursor: "pointer",
          margin: "0.5rem 0 1rem 0",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span>⌘</span>
          <span>Quick search…</span>
        </span>
        <kbd
          style={{
            background: "var(--surface-3)",
            padding: "0.15rem 0.35rem",
            borderRadius: "var(--r-xs)",
            fontSize: "0.7rem",
            color: "var(--muted)",
            border: "1px solid var(--border)",
          }}
        >
          Ctrl+K
        </kbd>
      </button>

      <AnimatePresence>
        {open && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "center",
              paddingTop: "14vh",
            }}
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(7, 8, 13, 0.75)",
                backdropFilter: "blur(4px)",
              }}
            />

            {/* Modal Dialog */}
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.18 }}
              style={{
                position: "relative",
                width: "90%",
                maxWidth: 540,
                background: "var(--surface-1)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--r-md)",
                boxShadow: "var(--shadow-lg)",
                overflow: "hidden",
                zIndex: 10000,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "0.75rem 1rem",
                  borderBottom: "1px solid var(--border)",
                  gap: "0.6rem",
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{ color: "var(--muted)", flexShrink: 0 }}
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  autoFocus
                  placeholder="Type a command or jump to page…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleNav}
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    color: "var(--text)",
                    fontSize: "0.95rem",
                    outline: "none",
                  }}
                />
                <button
                  onClick={() => setOpen(false)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--muted)",
                    cursor: "pointer",
                    padding: "0.2rem",
                  }}
                  aria-label="Close command palette"
                >
                  <IconX width={16} height={16} />
                </button>
              </div>

              <div style={{ maxHeight: 320, overflowY: "auto", padding: "0.4rem" }}>
                {filtered.length === 0 ? (
                  <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-dim)", fontSize: "0.875rem" }}>
                    No matching commands
                  </div>
                ) : (
                  filtered.map((c, idx) => {
                    const isSelected = idx === selectedIndex;
                    return (
                      <div
                        key={c.id}
                        onClick={c.action}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0.65rem 0.85rem",
                          borderRadius: "var(--r-sm)",
                          background: isSelected ? "var(--surface-hover)" : "transparent",
                          cursor: "pointer",
                          transition: "background var(--d-fast) var(--ease)",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 26,
                              height: 26,
                              borderRadius: "var(--r-xs)",
                              background: isSelected ? "var(--indigo-soft)" : "var(--surface-2)",
                              color: isSelected ? "var(--indigo)" : "var(--text-dim)",
                            }}
                          >
                            {c.icon}
                          </span>
                          <div>
                            <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "var(--text)" }}>
                              {c.title}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>
                              {c.description}
                            </div>
                          </div>
                        </div>

                        {c.shortcut && (
                          <span
                            style={{
                              fontSize: "0.72rem",
                              color: "var(--muted)",
                              background: "var(--surface-2)",
                              padding: "0.15rem 0.4rem",
                              borderRadius: "var(--r-xs)",
                              border: "1px solid var(--border)",
                            }}
                          >
                            {c.shortcut}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div
                style={{
                  padding: "0.5rem 1rem",
                  background: "var(--surface-2)",
                  borderTop: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.72rem",
                  color: "var(--muted)",
                }}
              >
                <span>↑↓ Navigate</span>
                <span>↵ Select</span>
                <span>ESC Close</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
