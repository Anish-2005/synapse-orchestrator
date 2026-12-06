"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { UserOut } from "@/lib/types";
import { Brand } from "./Brand";
import { CommandPalette } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";
import { IconActivity, IconChart, IconChevronRight, IconLogout, IconMenu, IconSettings, IconX } from "./icons";

export function Sidebar({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const isAdmin = user.role === "admin";
  const navigation = [
    { href: "/runs", label: "Runs", icon: IconActivity },
    { href: "/usage", label: "Usage", icon: IconChart },
    ...(isAdmin ? [{ href: "/org", label: "Settings", icon: IconSettings }] : []),
  ];
  const active = navigation.find(({ href }) => pathname === href || pathname.startsWith(href + "/"));
  const name = user.name.trim() || user.email;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || drawer.current?.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        setOpen(false);
        menu.current?.focus();
      }
      if (event.key !== "Tab") return;
      const actions = Array.from(drawer.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])
        .filter((element) => element.getClientRects().length > 0);
      const boundary = event.shiftKey ? actions.at(0) : actions.at(-1);
      if (document.activeElement === boundary) {
        event.preventDefault();
        (event.shiftKey ? actions.at(-1) : actions.at(0))?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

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
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            ref={menu}
            type="button"
            className="btn icon ghost menu-toggle"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            aria-expanded={open}
            aria-controls="workspace-navigation"
          >
            <IconMenu width={20} height={20} />
          </button>
          <Link href="/runs" className="mobile-brand"><Brand /></Link>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span>Workspace</span>
            <IconChevronRight width={13} height={13} />
            {pathname.startsWith("/runs/") ? (
              <>
                <Link href="/runs">Runs</Link>
                <IconChevronRight width={13} height={13} />
                <span aria-current="page">Run details</span>
              </>
            ) : <span aria-current="page">{active?.label ?? "Overview"}</span>}
          </nav>
          <ThemeToggle />
        </div>
      </header>

      {open && <div className="drawer-backdrop" aria-hidden="true" onClick={() => { setOpen(false); menu.current?.focus(); }} />}
      <aside ref={drawer} id="workspace-navigation" className={open ? "sidebar open" : "sidebar"}
        role={open ? "dialog" : undefined} aria-modal={open || undefined} aria-label={open ? "Workspace navigation" : undefined}>
        <div className="sidebar-brand">
          <Link href="/runs"><Brand /></Link>
          <button
            ref={close}
            type="button"
            className="btn icon ghost drawer-close"
            onClick={() => { setOpen(false); menu.current?.focus(); }}
            aria-label="Close navigation"
          >
            <IconX width={19} height={19} />
          </button>
        </div>

        <CommandPalette canManage={isAdmin} />

        <nav className="nav" aria-label="Workspace">
          <p className="nav-label">Workspace</p>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="nav-link" aria-current={active?.href === href ? "page" : undefined}>
              <Icon width={18} height={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="profile">
            <span className="profile-avatar" aria-hidden="true">{initials}</span>
            <div className="profile-text">
              <span className="profile-name" title={user.email}>{name}</span>
              <span className="profile-role">{user.role}</span>
            </div>
            <button
              type="button"
              className="btn icon ghost"
              onClick={logout}
              disabled={loggingOut}
              title="Sign out"
              aria-label="Sign out"
            >
              {loggingOut ? <span className="spinner" /> : <IconLogout width={17} height={17} />}
            </button>
          </div>
          {logoutError && <p className="error" role="alert">Sign-out failed. Try again.</p>}
        </div>
      </aside>
    </>
  );
}
