"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { clearWsToken } from "@/lib/client";
import type { UserOut } from "@/lib/types";
import { CommandPalette } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";
import { IconBolt, IconBuilding, IconChart, IconLogout, IconMenu, IconX } from "./icons";

const SECTIONS = [
  {
    label: "WORKSPACE",
    links: [
      { href: "/runs", label: "Runs & DAG", icon: <IconBolt className="nav-icon" /> },
      { href: "/usage", label: "Telemetry & Usage", icon: <IconChart className="nav-icon" /> },
    ],
  },
  {
    label: "SETTINGS",
    links: [{ href: "/org", label: "Organization & Keys", icon: <IconBuilding className="nav-icon" /> }],
  },
];

export function Sidebar({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const logout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      clearWsToken();
      router.push("/login");
      router.refresh();
    }
  };

  const initials = (user.name || user.email || "?").trim().slice(0, 2).toUpperCase();

  return (
    <>
      <header className="topbar">
        <button className="menu-toggle" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
          <IconMenu width={16} height={16} />
        </button>
        <Link href="/runs" className="topbar-brand" style={{ textDecoration: "none" }}>
          <span className="brand-mark">◆</span>
          SYNAPSE
        </Link>
        <div style={{ marginLeft: "auto", maxWidth: 130 }}>
          <ThemeToggle />
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            key="backdrop"
            className="backdrop show"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar${open ? " open" : ""}`}>
        <div className="brand">
          <Link href="/runs" className="brand-logo" style={{ textDecoration: "none", color: "inherit" }}>
            <span className="brand-mark">◆</span>
            <span className="brand-name">SYNAPSE</span>
          </Link>
          <span className="brand-badge">v2.0</span>
          <button className="drawer-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <IconX width={14} height={14} />
          </button>
        </div>

        <CommandPalette />

        <nav className="nav">
          {SECTIONS.map((section) => (
            <div key={section.label} className="nav-group">
              <div className="nav-section-title">{section.label}</div>
              {section.links.map((l) => {
                const active = pathname.startsWith(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`nav-link${active ? " active" : ""}`}
                  >
                    {l.icon}
                    <span>{l.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="whoami">
            <div className="whoami-avatar">{initials}</div>
            <div className="whoami-body">
              <div className="whoami-name">{user.name}</div>
              <div className="whoami-email mono">{user.email}</div>
            </div>
            <span className="whoami-role-badge">{user.role}</span>
          </div>

          <ThemeToggle />

          <button className="btn ghost logout-btn" onClick={logout} disabled={loggingOut}>
            {loggingOut ? (
              <>
                <span className="spinner" /> Logging out…
              </>
            ) : (
              <>
                <IconLogout width={14} height={14} /> Log out
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
