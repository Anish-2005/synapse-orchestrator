"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { UserOut } from "@/lib/types";
import { Brand } from "./Brand";
import { CommandPalette } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";
import { IconCheck, IconChevronDown, IconLogout } from "./icons";

type Dropdown = "navigation" | "account";

export function WorkspaceHeader({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<Dropdown | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const navigationMenu = useRef<HTMLDivElement>(null);
  const accountMenu = useRef<HTMLDivElement>(null);
  const isAdmin = user.role === "admin";
  const name = user.name.trim() || user.email;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const navigation = [
    { href: "/runs", label: "Runs" },
    { href: "/usage", label: "Usage" },
    ...(isAdmin ? [{ href: "/org", label: "Settings" }] : []),
  ];
  const active = navigation.find(({ href }) => pathname === href || pathname.startsWith(href + "/"));

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;
    const current = (open === "navigation" ? navigationMenu : accountMenu).current;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !current?.contains(event.target)) setOpen(null);
    }

    function dismissWithEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setOpen(null);
      current?.querySelector("button")?.focus();
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissWithEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissWithEscape);
    };
  }, [open]);

  function toggleDropdown(dropdown: Dropdown) {
    setOpen((current) => current === dropdown ? null : dropdown);
  }

  function closeOnBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
  }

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

  const links = navigation.map(({ href, label }) => (
    <Link key={href} href={href} onClick={() => setOpen(null)}
      aria-current={pathname === href ? "page" : active?.href === href ? "location" : undefined}>
      {label}
    </Link>
  ));

  return (
    <header className="workspace-header">
      <div className="workspace-header-inner">
        <Link href="/runs" className="workspace-home" aria-label="Synapse home"><Brand /></Link>
        <nav className="workspace-nav" aria-label="Workspace">{links}</nav>

        <div className="workspace-dropdown workspace-mobile-nav" ref={navigationMenu} onBlur={closeOnBlur}>
          <button type="button" className="workspace-page-trigger" aria-label={"Workspace navigation, " + (active?.label ?? "Browse")}
            aria-expanded={open === "navigation"} aria-controls="workspace-page-links" onClick={() => toggleDropdown("navigation")}>
            <span>{active?.label ?? "Browse"}</span><IconChevronDown width={14} height={14} />
          </button>
          <nav id="workspace-page-links" className="workspace-popover workspace-page-links" aria-label="Workspace pages" hidden={open !== "navigation"}>
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setOpen(null)}
                aria-current={pathname === href ? "page" : active?.href === href ? "location" : undefined}>
                {label}{active?.href === href && <IconCheck width={15} height={15} />}
              </Link>
            ))}
          </nav>
        </div>

        <div className="workspace-actions">
          <CommandPalette canManage={isAdmin} />
          <div className="workspace-dropdown" ref={accountMenu} onBlur={closeOnBlur}>
            <button type="button" className="workspace-account-trigger" aria-label="Account menu" title="Account menu"
              aria-expanded={open === "account"} aria-controls="workspace-account-panel" onClick={() => toggleDropdown("account")}>
              <span className="workspace-initials" aria-hidden="true">{initials}</span>
              <IconChevronDown className="workspace-account-chevron" width={13} height={13} />
            </button>
            <div id="workspace-account-panel" className="workspace-popover workspace-account-panel" hidden={open !== "account"}>
              <div className="workspace-account-info">
                <strong>{name}</strong>
                <span>{user.role}</span>
              </div>
              <ThemeToggle labelled />
              <button type="button" className="workspace-menu-action" disabled={loggingOut} onClick={logout}>
                {loggingOut ? <span className="spinner" /> : <IconLogout width={17} height={17} />}
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      </div>
      {logoutError && <p className="workspace-error error" role="alert">Sign-out failed. Try again.</p>}
    </header>
  );
}
