"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "./icons";

export function ThemeToggle({ labelled = false }: { labelled?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const next = theme === "light" ? "dark" : "light";
  const label = `Switch to ${next} theme`;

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
    <button type="button" className={labelled ? "workspace-menu-action" : "btn icon ghost theme-toggle"}
      title={labelled ? undefined : label} aria-label={label} onClick={toggle}>
      {theme === "dark" ? <IconSun width={18} height={18} /> : <IconMoon width={18} height={18} />}
      {labelled && label}
    </button>
  );
}
