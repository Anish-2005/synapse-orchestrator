"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { clearWsToken } from "@/lib/client";
import type { UserOut } from "@/lib/types";

const links = [
  { href: "/runs", label: "Runs" },
  { href: "/usage", label: "Usage" },
  { href: "/org", label: "Organization" },
];

export function Sidebar({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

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

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">◆</span>
        <span className="brand-name">SYNAPSE</span>
      </div>
      <nav className="nav">
        {links.map((l) => {
          const active = l.href === "/runs" ? pathname.startsWith(l.href) : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={`nav-link${active ? " active" : ""}`}>
              {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <div className="whoami">
          <div className="whoami-name">{user.name}</div>
          <div className="whoami-email">{user.email}</div>
          <div className="whoami-role">{user.role === "admin" ? "Administrator" : "Member"}</div>
        </div>
        <button className="btn ghost" onClick={logout} disabled={loggingOut}>
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </div>
    </aside>
  );
}
