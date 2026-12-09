"use client";

import { useEffect, useState } from "react";
import { IconMoon } from "./icons";

export function ThemeToggle({ labelled = false }: { labelled?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const next = theme === "light" ? "dark" : "light";

  function toggle() {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("synapse-theme", next);
    } catch {
      // The theme still applies for this page when storage is unavailable.
    }
  }

  return (
    <button type="button" className={labelled ? "workspace-menu-action theme-toggle" : "btn ghost theme-toggle"}
      role="switch" aria-checked={theme === "dark"} aria-label="Dark mode" title={labelled ? undefined : "Dark mode"} onClick={toggle}>
      <IconMoon width={16} height={16} />
      {labelled && <span>Dark mode</span>}
      <span className="theme-switch-track" aria-hidden="true" />
    </button>
  );
}
