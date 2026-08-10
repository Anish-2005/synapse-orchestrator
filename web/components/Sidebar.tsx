"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { clearWsToken } from "@/lib/client";
import type { UserOut } from "@/lib/types";

const links = [
  {
    href: "/runs",
    label: "Runs",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 5.5v13l9-6.5-9-6.5Z" fill="currentColor" stroke="none" opacity="0.9" />
      </svg>
    ),
  },
  {
    href: "/usage",
    label: "Usage",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M5 20v-6" />
        <path d="M10 20V9" />
        <path d="M15 20v-9" />
        <path d="M20 20V4" />
      </svg>
    ),
  },
  {
    href: "/org",
    label: "Organization",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
        <path d="M16 6.5a3 3 0 0 1 0 5.6" />
        <path d="M17.5 15.2a5.5 5.5 0 0 1 3 4.8" />
      </svg>
    ),
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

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
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M3 12h18" />
            <path d="M3 18h18" />
          </svg>
        </button>
        <Link href="/runs" className="topbar-brand" style={{ textDecoration: "none" }}>
          <span className="brand-mark" style={{ width: 24, height: 24, fontSize: 11 }}>◆</span>
          SYNAPSE
        </Link>
      </header>

      <div className={`backdrop${open ? " show" : ""}`} onClick={() => setOpen(false)} />

      <aside className={`sidebar${open ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">◆</span>
          <span className="brand-name">SYNAPSE</span>
          <button className="drawer-close" onClick={() => setOpen(false)} aria-label="Close menu">
            ✕
          </button>
        </div>

        <motion.nav
          className="nav"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
        >
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <motion.div
                key={l.href}
                variants={{
                  hidden: { opacity: 0, y: 6 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE } },
                }}
              >
                <Link href={l.href} className={`nav-link${active ? " active" : ""}`}>
                  {l.icon}
                  {l.label}
                </Link>
              </motion.div>
            );
          })}
        </motion.nav>

        <motion.div
          className="sidebar-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.3 }}
        >
          <div className="whoami">
            <div className="whoami-avatar">{initials}</div>
            <div className="whoami-body">
              <div className="whoami-name">{user.name}</div>
              <div className="whoami-email">{user.email}</div>
              <div className="whoami-role">{user.role === "admin" ? "Administrator" : "Member"}</div>
            </div>
          </div>
          <button className="btn ghost" onClick={logout} disabled={loggingOut}>
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </motion.div>
      </aside>
    </>
  );
}
