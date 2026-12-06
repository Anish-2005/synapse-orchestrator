"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import type { UserOut } from "@/lib/types";
import { Brand } from "./Brand";
import { CommandPalette } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";
import { IconActivity, IconChart, IconLogout, IconSettings } from "./icons";

export function WorkspaceHeader({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const isAdmin = user.role === "admin";
  const name = user.name.trim() || user.email;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const navigation = [
    { href: "/runs", label: "Runs", icon: IconActivity },
    { href: "/usage", label: "Usage", icon: IconChart },
    ...(isAdmin ? [{ href: "/org", label: "Settings", icon: IconSettings }] : []),
  ];

  async function logout() {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed");
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError(true);
      setLoggingOut(false);
    }
  }

  return (
    <header className="workspace-header">
      <div className="workspace-header-inner">
        <Link href="/runs" className="workspace-home"><Brand /></Link>
        <nav className="workspace-nav" aria-label="Workspace">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined}>
              <Icon width={16} height={16} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="workspace-actions">
          <CommandPalette canManage={isAdmin} />
          <ThemeToggle />
          <div className="workspace-account">
            <span className="profile-avatar" aria-hidden="true">{initials}</span>
            <span className="profile-text">
              <span className="profile-name" title={user.email}>{name}</span>
              <span className="profile-role">{user.role}</span>
            </span>
            <button type="button" className="btn icon ghost" title="Sign out" aria-label="Sign out" disabled={loggingOut} onClick={logout}>
              {loggingOut ? <span className="spinner" /> : <IconLogout width={17} height={17} />}
            </button>
          </div>
        </div>
      </div>
      {logoutError && <p className="workspace-error error" role="alert">Sign-out failed. Try again.</p>}
    </header>
  );
}
