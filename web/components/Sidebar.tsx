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
    label: "Workspace",
    links: [
      { href: "/runs", label: "Runs", icon: <IconBolt className="nav-icon" /> },
      { href: "/usage", label: "Usage", icon: <IconChart className="nav-icon" /> },
    ],
  },
  {
    label: "Manage",
    links: [{ href: "/org", label: "Organization", icon: <IconBuilding className="nav-icon" /> }],
  },
];

const EASE = [0.16, 1, 0.3, 1] as const;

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
          <IconMenu width={18} height={18} />
        </button>
        <Link href="/runs" className="topbar-brand" style={{ textDecoration: "none" }}>
          <span className="brand-mark" style={{ width: 24, height: 24, fontSize: 11 }}>◆</span>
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
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar${open ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">◆</span>
          <span className="brand-name">SYNAPSE</span>
          <button className="drawer-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <IconX width={15} height={15} />
          </button>
        </div>

        <CommandPalette />

        <motion.nav
          className="nav"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
        >
          {SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="nav-section">{section.label}</div>
              {section.links.map((l) => {
                const active = pathname.startsWith(l.href);
                return (
                  <motion.div
                    key={l.href}
                    variants={{
                      hidden: { opacity: 0, x: -8 },
                      show: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
                    }}
                  >
                    <Link href={l.href} className={`nav-link${active ? " active" : ""}`}>
                      {l.icon}
                      {l.label}
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          ))}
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
          <ThemeToggle />
          <button className="btn ghost" onClick={logout} disabled={loggingOut}>
            {loggingOut ? (
              <>
                <span className="spinner" /> Logging out…
              </>
            ) : (
              <>
                <IconLogout width={15} height={15} /> Log out
              </>
            )}
          </button>
        </motion.div>
      </aside>
    </>
  );
}
