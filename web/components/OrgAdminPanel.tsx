"use client";

import { useState } from "react";

import { clientFetch } from "@/lib/client";
import type { ApiKeyCreatedOut, ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";
import { IconCheck, IconCopy, IconKey, IconPlus, IconShield, IconSettings, IconUsers } from "./icons";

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
  const [confirmRevokeKey, setConfirmRevokeKey] = useState<string | null>(null);
  const [confirmRevokeInvite, setConfirmRevokeInvite] = useState<string | null>(null);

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
    if (confirmRevokeInvite !== id) {
      setConfirmRevokeInvite(id);
      setTimeout(() => setConfirmRevokeInvite(null), 3000);
      return;
    }
    setConfirmRevokeInvite(null);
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
        {
          id: created.id,
          name: created.name,
          prefix: created.prefix,
          role: "member",
          created_at: "",
          last_used_at: null,
          revoked_at: null,
        },
      ]);
      setNewKeyName("");
      setOnceKey(created.key);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create API key");
    }
  };

  const revokeKey = async (id: string) => {
    if (confirmRevokeKey !== id) {
      setConfirmRevokeKey(id);
      setTimeout(() => setConfirmRevokeKey(null), 3000);
      return;
    }
    setConfirmRevokeKey(null);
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
      {/* Global error banner */}
      {error && (
        <div className="org-error-banner">
          {error}
        </div>
      )}

      {/* ── Settings ─────────────────────────────────── */}
      <form className="card org-card" onSubmit={saveSettings}>
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconSettings width={14} height={14} />
              </span>
              Workspace Settings
            </div>
            <div className="card-desc">Name, rate limits, and concurrency controls</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {saved && (
              <span className="org-saved-hint">
                <IconCheck width={12} height={12} /> Saved
              </span>
            )}
            <button className="btn primary small" disabled={busy}>
              {busy ? <><span className="spinner" /> Saving…</> : "Save changes"}
            </button>
          </div>
        </div>

        <div className="org-settings-grid">
          <div className="org-field">
            <label htmlFor="org-name-input" className="org-field-label">
              <span>Workspace name</span>
            </label>
            <input
              id="org-name-input"
              className="org-field-input"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Acme Corp"
            />
          </div>
          <div className="org-field">
            <label htmlFor="rate-limit-input" className="org-field-label">
              <span>Rate limit</span>
              <span className="org-field-hint">req / min</span>
            </label>
            <input
              id="rate-limit-input"
              className="org-field-input"
              type="number"
              min={1}
              max={10000}
              value={rateLimit}
              onChange={(e) => setRateLimit(e.target.value)}
            />
          </div>
          <div className="org-field">
            <label htmlFor="max-concurrent-input" className="org-field-label">
              <span>Max concurrent runs</span>
              <span className="org-field-hint">parallel</span>
            </label>
            <input
              id="max-concurrent-input"
              className="org-field-input"
              type="number"
              min={1}
              max={100}
              value={maxConcurrent}
              onChange={(e) => setMaxConcurrent(e.target.value)}
            />
          </div>
        </div>
      </form>

      {/* ── Team Invites ─────────────────────────────── */}
      <section className="card org-card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconUsers width={14} height={14} />
              </span>
              Team Invites
            </div>
            <div className="card-desc">
              {activeInvites.length} active invite{activeInvites.length !== 1 ? "s" : ""}
            </div>
          </div>
          <div className="org-invite-actions">
            <button type="button" className="btn ghost small" onClick={() => createInvite("member")}>
              <IconPlus width={12} height={12} /> Member
            </button>
            <button type="button" className="btn ghost small" onClick={() => createInvite("admin")}>
              <IconShield width={12} height={12} /> Admin
            </button>
          </div>
        </div>

        {activeInvites.length === 0 ? (
          <div className="org-empty">
            <span className="org-empty-icon"><IconUsers width={16} height={16} /></span>
            <span>No active invites. Generate an invite link to onboard teammates.</span>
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
                    <td>
                      <code className="org-code">{i.code}</code>
                    </td>
                    <td>
                      <span className={`role-pill${i.role === "admin" ? " role-admin" : ""}`}>
                        {i.role}
                      </span>
                    </td>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {new Date(i.expires_at).toLocaleDateString(undefined, {
                        month: "short", day: "numeric", year: "numeric",
                      })}
                    </td>
                    <td className="row-actions row-reveal">
                      <button className="btn ghost small" onClick={() => copy(i.code)}>
                        {copied === i.code ? <><IconCheck width={12} height={12} /> Copied</> : <><IconCopy width={12} height={12} /> Copy</>}
                      </button>
                      <button
                        className={`btn small ${confirmRevokeInvite === i.id ? "danger" : "ghost"}`}
                        onClick={() => revokeInvite(i.id)}
                      >
                        {confirmRevokeInvite === i.id ? "Confirm?" : "Revoke"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── API Keys ─────────────────────────────────── */}
      <section className="card org-card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconKey width={14} height={14} />
              </span>
              API Keys
            </div>
            <div className="card-desc">Programmatic access for CI/CD, SDK integrations, and automation</div>
          </div>
        </div>

        {/* Once-shown secret key reveal */}
        {onceKey && (
          <div className="org-secret-reveal">
            <div className="org-secret-label">
              <IconKey width={12} height={12} />
              Secret key — copy now, it cannot be shown again
            </div>
            <div className="org-secret-row">
              <code className="org-secret-code">{onceKey}</code>
              <button className="btn ghost small" onClick={() => copy(onceKey)}>
                {copied === onceKey ? <><IconCheck width={12} height={12} /> Copied</> : <><IconCopy width={12} height={12} /> Copy</>}
              </button>
            </div>
          </div>
        )}

        {/* Create new key */}
        <form className="org-key-form" onSubmit={createKey}>
          <label htmlFor="new-key-name" className="sr-only">API key label</label>
          <input
            id="new-key-name"
            className="org-field-input"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key label — e.g. production-worker, ci-runner"
            aria-label="API key label"
          />
          <button className="btn primary small" disabled={!newKeyName.trim()}>
            <IconPlus width={12} height={12} /> Create key
          </button>
        </form>

        {keys.length === 0 ? (
          <div className="org-empty">
            <span className="org-empty-icon"><IconKey width={16} height={16} /></span>
            <span>No API keys yet. Create one to integrate with the REST API.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Prefix</th>
                  <th>Role</th>
                  <th>Last Used</th>
                  <th>Status</th>
                  <th className="row-actions" style={{ width: 0 }} />
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td style={{ fontWeight: 600 }}>{k.name}</td>
                    <td><code className="org-prefix">{k.prefix}…</code></td>
                    <td>
                      <span className={`role-pill${k.role === "admin" ? " role-admin" : ""}`}>{k.role}</span>
                    </td>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {k.last_used_at
                        ? new Date(k.last_used_at).toLocaleString(undefined, {
                            month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                          })
                        : "Never"}
                    </td>
                    <td>
                      <span className={`key-status-pill${k.revoked_at ? " revoked" : " active"}`}>
                        {k.revoked_at ? "Revoked" : "Active"}
                      </span>
                    </td>
                    <td className="row-actions row-reveal">
                      {!k.revoked_at && (
                        <button
                          className={`btn small ${confirmRevokeKey === k.id ? "danger" : "ghost"}`}
                          onClick={() => revokeKey(k.id)}
                        >
                          {confirmRevokeKey === k.id ? "Confirm revoke?" : "Revoke"}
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
