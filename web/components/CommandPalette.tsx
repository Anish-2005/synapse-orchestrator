"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { EmptyState } from "./EmptyState";
import { IconActivity, IconChart, IconLayers, IconPlus, IconSearch, IconSettings, IconX } from "./icons";

const commands = [
  { id: "new-run", label: "New run", description: "Open the run composer", href: "/runs#task-input", icon: IconPlus },
  { id: "runs", label: "Runs", description: "Browse execution history", href: "/runs", icon: IconActivity },
  { id: "usage", label: "Usage", description: "View tokens and estimated costs", href: "/usage", icon: IconChart },
  { id: "settings", label: "Settings", description: "Manage the workspace", href: "/org", icon: IconSettings },
  { id: "api-docs", label: "API documentation", description: "Open the local FastAPI reference", href: "http://127.0.0.1:8000/docs", icon: IconLayers },
];

export function CommandPalette({ canManage }: { canManage: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [index, setIndex] = useState(0);
  const pathname = usePathname();
  const router = useRouter();
  const query = search.trim().toLowerCase();
  const results = commands.filter(({ id, label, description }) =>
    (canManage || id !== "settings")
    && (process.env.NODE_ENV === "development" || id !== "api-docs")
    && `${label} ${description}`.toLowerCase().includes(query)
  );

  function show() {
    if (dialog.current?.open) return;
    setSearch("");
    setIndex(0);
    dialog.current?.showModal();
    searchInput.current?.focus();
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else show();
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);

  function select(command: (typeof commands)[number]) {
    dialog.current?.close();
    if (command.id === "new-run" && pathname === "/runs") {
      document.getElementById("task-input")?.focus();
    } else if (command.id === "api-docs") {
      window.open(command.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(command.href);
    }
  }

  function navigate(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!results.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setIndex((current) => (current + direction + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(results[index]);
    }
  }

  return (
    <>
      <button
        type="button"
        className="command-trigger"
        onClick={show}
        aria-label="Quick search"
        title="Quick search (Ctrl+K)"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
      >
        <IconSearch width={18} height={18} />
      </button>
      <dialog
        ref={dialog}
        className="command-dialog"
        aria-label="Quick search"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        <div className="command-panel">
          <div className="command-search">
            <div className="control-frame">
              <IconSearch width={18} height={18} />
              <input
                ref={searchInput}
                type="search"
                placeholder="Search pages and actions"
                aria-label="Search pages and actions"
                role="combobox"
                aria-controls="command-results"
                aria-expanded={results.length > 0}
                aria-activedescendant={results[index] ? `command-${results[index].id}` : undefined}
                value={search}
                onChange={(event) => { setSearch(event.target.value); setIndex(0); }}
                onKeyDown={navigate}
              />
              {search && (
                <button type="button" className="control-action" aria-label="Clear quick search" onClick={() => {
                  setSearch("");
                  setIndex(0);
                  searchInput.current?.focus();
                }}>
                  <IconX width={14} height={14} />
                </button>
              )}
            </div>
            <button type="button" className="btn icon ghost" onClick={() => dialog.current?.close()} aria-label="Close search">
              <IconX width={18} height={18} />
            </button>
          </div>
          <div className="command-results" id="command-results" role="listbox" aria-label="Commands" hidden={results.length === 0}>
            {results.map((item, position) => (
              <button
                key={item.id}
                id={`command-${item.id}`}
                type="button"
                role="option"
                aria-selected={position === index}
                className="command-item"
                tabIndex={-1}
                onMouseMove={() => setIndex(position)}
                onClick={() => select(item)}
              >
                <span className="command-icon"><item.icon width={18} height={18} /></span>
                <span><strong>{item.label}</strong><span>{item.description}</span></span>
              </button>
            ))}
          </div>
          <div role="status">
            {results.length === 0 && <EmptyState layout="inline" icon={<IconSearch />} title="No matching commands"
              description="Try a page name, such as Runs or Usage." />}
          </div>
          <div className="command-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>
        </div>
      </dialog>
    </>
  );
}
