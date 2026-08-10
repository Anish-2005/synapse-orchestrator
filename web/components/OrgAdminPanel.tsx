"use client";

import { useState } from "react";

import { clientFetch } from "@/lib/client";
import type { ApiKeyCreatedOut, ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";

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

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <>
      <form className="card settings-form" onSubmit={saveSettings}>
        <div className="card-head">
          <h2>Settings</h2>
        </div>
        <div className="form-grid">
          <label>
            Organization name
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </label>
          <label>
            Rate limit (requests / min)
            <input type="number" min={1} max={10000} value={rateLimit} onChange={(e) => setRateLimit(e.target.value)} />
          </label>
          <label>
            Max concurrent runs
            <input type="number" min={1} max={100} value={maxConcurrent} onChange={(e) => setMaxConcurrent(e.target.value)} />
          </label>
        </div>
        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </button>
      </form>

      <section className="card">
        <div className="card-head">
          <h2>Invites</h2>
          <div className="inline-actions">
            <button className="btn ghost small" onClick={() => createInvite("member")}>
              + Invite member
            </button>
            <button className="btn ghost small" onClick={() => createInvite("admin")}>
              + Invite admin
            </button>
          </div>
        </div>
        {invites.length === 0 ? (
          <p className="empty">No active invites. Create one to add teammates.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Role</th>
                <th>Expires</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {invites
                .filter((i) => !i.used_at)
                .map((i) => (
                  <tr key={i.id}>
                    <td className="mono">{i.code}</td>
                    <td>{i.role}</td>
                    <td className="muted">{new Date(i.expires_at).toLocaleDateString()}</td>
                    <td className="row-actions">
                      <button className="btn ghost small" onClick={() => copy(i.code)}>
                        Copy
                      </button>
                      <button className="btn ghost small" onClick={() => revokeInvite(i.id)}>
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>API keys</h2>
        </div>
        {onceKey && (
          <div className="once-key">
            <div className="once-key-label">New key — copy it now, it will not be shown again:</div>
            <code className="mono">{onceKey}</code>
            <button className="btn ghost small" onClick={() => copy(onceKey)}>
              Copy
            </button>
          </div>
        )}
        <form className="inline-form" onSubmit={createKey}>
          <input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key name (e.g. ci)"
          />
          <button className="btn primary" disabled={!newKeyName.trim()}>
            Create key
          </button>
        </form>
        {keys.length === 0 ? (
          <p className="empty">No API keys yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Prefix</th>
                <th>Role</th>
                <th>Last used</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id}>
                  <td>{k.name}</td>
                  <td className="mono">{k.prefix}…</td>
                  <td>{k.role}</td>
                  <td className="muted">{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : "never"}</td>
                  <td>{k.revoked_at ? <span className="badge status-cancelled">REVOKED</span> : <span className="badge status-completed">ACTIVE</span>}</td>
                  <td className="row-actions">
                    {!k.revoked_at && (
                      <button className="btn ghost small" onClick={() => revokeKey(k.id)}>
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
