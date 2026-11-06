"use client";

import { useState } from "react";

import { clientFetch } from "@/lib/client";
import type { ApiKeyCreatedOut, ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";
import { IconCheck, IconCopy, IconKey, IconPlus, IconUsers } from "./icons";

interface OrgAdminPanelProps {
  org: OrgOut;
  invites: InviteOut[];
  keys: ApiKeyOut[];
}

export function OrgAdminPanel({ org, invites: initialInvites, keys: initialKeys }: OrgAdminPanelProps) {
  const [orgName, setOrgName] = useState(org.name);
  const [rateLimit, setRateLimit] = useState(String(org.rate_limit_per_min));
  const [maxConcurrent, setMaxConcurrent] = useState(String(org.max_concurrent_runs));
  const [invites, setInvites] = useState(initialInvites);
  const [keys, setKeys] = useState(initialKeys);
  const [newKeyName, setNewKeyName] = useState("");
  const [onceKey, setOnceKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      await clientFetch<OrgOut>("/api/v1/org", {
        method: "PATCH",
        body: JSON.stringify({
          name: orgName.trim() || undefined,
          rate_limit_per_min: Number(rateLimit),
          max_concurrent_runs: Number(maxConcurrent),
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async (role: string) => {
    setError("");
    try {
      const invite = await clientFetch<InviteOut>("/api/v1/org/invites", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      setInvites((prev) => [...prev, invite]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invite");
    }
  };

  const revokeInvite = async (id: string) => {
    await clientFetch(`/api/v1/org/invites/${id}`, { method: "DELETE" });
    setInvites((prev) => prev.map((i) => (i.id === id ? { ...i, used_at: i.used_at ?? "now" } : i)));
  };

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!newKeyName.trim()) return;
    try {
      const created = await clientFetch<ApiKeyCreatedOut>("/api/v1/api-keys", {
        method: "POST",
        body: JSON.stringify({ name: newKeyName.trim() }),
      });
      setKeys((prev) => [
        ...prev,
        { id: created.id, name: created.name, prefix: created.prefix, role: "member", created_at: "", last_used_at: null, revoked_at: null },
      ]);
      setNewKeyName("");
      setOnceKey(created.key);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create API key");
    }
  };

  const revokeKey = async (id: string) => {
    await clientFetch(`/api/v1/api-keys/${id}`, { method: "DELETE" });
    setKeys((prev) => prev.map((k) => (k.id === id ? { ...k, revoked_at: k.revoked_at ?? "now" } : k)));
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  const activeInvites = invites.filter((i) => !i.used_at);

  return (
    <>
      <form className="card" onSubmit={saveSettings}>
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconKey width={15} height={15} />
              </span>
              Settings
            </div>
            <div className="card-desc">Workspace limits and identity</div>
          </div>
        </div>
        <div className="form-grid">
          <label htmlFor="org-name-input">
            Organization name
            <input id="org-name-input" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </label>
          <label htmlFor="rate-limit-input">
            Rate limit <span className="hint">(requests / min)</span>
            <input id="rate-limit-input" type="number" min={1} max={10000} value={rateLimit} onChange={(e) => setRateLimit(e.target.value)} />
          </label>
          <label htmlFor="max-concurrent-input">
            Max concurrent runs
            <input id="max-concurrent-input" type="number" min={1} max={100} value={maxConcurrent} onChange={(e) => setMaxConcurrent(e.target.value)} />
          </label>
        </div>
        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button className="btn primary" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner" /> Saving…
              </>
            ) : (
              "Save settings"
            )}
          </button>
          {saved && (
            <span style={{ color: "var(--green)", fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
              <IconCheck width={14} height={14} /> Settings saved
            </span>
          )}
        </div>
      </form>

      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconUsers width={15} height={15} />
              </span>
              Invites
            </div>
            <div className="card-desc">{activeInvites.length} active</div>
          </div>
          <div className="inline-actions">
            <button className="btn ghost small" onClick={() => createInvite("member")}>
              <IconPlus width={14} height={14} /> Member
            </button>
            <button className="btn ghost small" onClick={() => createInvite("admin")}>
              <IconPlus width={14} height={14} /> Admin
            </button>
          </div>
        </div>
        {activeInvites.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconUsers width={18} height={18} />
            </span>
            No active invites. Create one to add teammates.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Role</th>
                  <th>Expires</th>
                  <th className="row-actions" style={{ width: 0 }} />
                </tr>
              </thead>
              <tbody>
                {activeInvites.map((i) => (
                  <tr key={i.id}>
                    <td className="mono">{i.code}</td>
                    <td>
                      <span className={`badge ${i.role === "admin" ? "admin" : "muted"}`}>{i.role}</span>
                    </td>
                    <td className="muted">{new Date(i.expires_at).toLocaleDateString()}</td>
                    <td className="row-actions row-reveal">
                      <button className="btn ghost small" onClick={() => copy(i.code)}>
                        {copied === i.code ? <IconCheck width={13} height={13} /> : <IconCopy width={13} height={13} />}
                        {copied === i.code ? "Copied" : "Copy"}
                      </button>
                      <button className="btn ghost small" onClick={() => revokeInvite(i.id)}>
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconKey width={15} height={15} />
              </span>
              API keys
            </div>
            <div className="card-desc">Programmatic access for CI and automation</div>
          </div>
        </div>
        {onceKey && (
          <div className="once-key">
            <div className="once-key-label">New key — copy it now, it will not be shown again:</div>
            <code className="mono">{onceKey}</code>
            <button className="btn ghost small" onClick={() => copy(onceKey)}>
              {copied === onceKey ? <IconCheck width={13} height={13} /> : <IconCopy width={13} height={13} />}
              {copied === onceKey ? "Copied" : "Copy"}
            </button>
          </div>
        )}
        <form className="inline-form" onSubmit={createKey}>
          <label htmlFor="new-key-name" className="sr-only">
            API key name
          </label>
          <input
            id="new-key-name"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key name (e.g. ci)"
            aria-label="API key name"
          />
          <button className="btn primary" disabled={!newKeyName.trim()}>
            Create key
          </button>
        </form>
        {keys.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconKey width={18} height={18} />
            </span>
            No API keys yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Prefix</th>
                  <th>Role</th>
                  <th>Last used</th>
                  <th>Status</th>
                  <th className="row-actions" style={{ width: 0 }} />
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td>{k.name}</td>
                    <td className="mono">{k.prefix}…</td>
                    <td>{k.role}</td>
                    <td className="muted">{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : "never"}</td>
                    <td>
                      {k.revoked_at ? (
                        <span className="badge status-cancelled">REVOKED</span>
                      ) : (
                        <span className="badge status-completed">ACTIVE</span>
                      )}
                    </td>
                    <td className="row-actions row-reveal">
                      {!k.revoked_at && (
                        <button className="btn danger small" onClick={() => revokeKey(k.id)}>
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
