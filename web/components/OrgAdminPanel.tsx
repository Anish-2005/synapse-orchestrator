"use client";

import { useState } from "react";

import { clientFetch } from "@/lib/client";
import type { ApiKeyCreatedOut, ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";
import { IconBuilding, IconCheck, IconCopy, IconKey, IconPlus, IconShield, IconUsers } from "./icons";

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
      {/* Settings Form */}
      <form className="card" onSubmit={saveSettings}>
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconBuilding width={15} height={15} />
              </span>
              Organization Settings
            </div>
            <div className="card-desc">Configure workspace identity, rate limits, and concurrency caps</div>
          </div>
        </div>

        <div className="form-grid">
          <label htmlFor="org-name-input">
            Organization name
            <input
              id="org-name-input"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="E.g. Acme Corp"
            />
          </label>
          <label htmlFor="rate-limit-input">
            Rate limit <span className="hint">(requests / min)</span>
            <input
              id="rate-limit-input"
              type="number"
              min={1}
              max={10000}
              value={rateLimit}
              onChange={(e) => setRateLimit(e.target.value)}
            />
          </label>
          <label htmlFor="max-concurrent-input">
            Max concurrent runs
            <input
              id="max-concurrent-input"
              type="number"
              min={1}
              max={100}
              value={maxConcurrent}
              onChange={(e) => setMaxConcurrent(e.target.value)}
            />
          </label>
        </div>

        {error && (
          <div
            className="error"
            style={{
              background: "var(--red-soft)",
              border: "1px solid rgba(244,122,134,0.3)",
              padding: "9px 12px",
              borderRadius: 8,
              marginBottom: 12,
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: 6 }}>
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
            <span
              style={{
                color: "var(--green)",
                fontSize: "0.85rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
              }}
            >
              <IconCheck width={14} height={14} /> Settings saved successfully
            </span>
          )}
        </div>
      </form>

      {/* Team Invites */}
      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon" style={{ color: "var(--cyan)" }}>
                <IconUsers width={15} height={15} />
              </span>
              Team Invites
            </div>
            <div className="card-desc">
              {activeInvites.length} active invite{activeInvites.length === 1 ? "" : "s"} available
            </div>
          </div>
          <div className="inline-actions" style={{ display: "flex", gap: "6px" }}>
            <button type="button" className="btn ghost small" onClick={() => createInvite("member")}>
              <IconPlus width={13} height={13} /> Member Invite
            </button>
            <button type="button" className="btn ghost small" onClick={() => createInvite("admin")}>
              <IconShield width={13} height={13} /> Admin Invite
            </button>
          </div>
        </div>

        {activeInvites.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconUsers width={18} height={18} />
            </span>
            No active invites. Generate an invite link to onboard teammates.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Invite Code</th>
                  <th>Role</th>
                  <th>Expires</th>
                  <th className="row-actions" style={{ width: 0 }} />
                </tr>
              </thead>
              <tbody>
                {activeInvites.map((i) => (
                  <tr key={i.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {i.code}
                    </td>
                    <td>
                      <span className={`badge ${i.role === "admin" ? "admin" : "muted"}`}>{i.role}</span>
                    </td>
                    <td className="muted">{new Date(i.expires_at).toLocaleDateString()}</td>
                    <td className="row-actions row-reveal">
                      <button className="btn ghost small" onClick={() => copy(i.code)}>
                        {copied === i.code ? (
                          <IconCheck width={13} height={13} />
                        ) : (
                          <IconCopy width={13} height={13} />
                        )}
                        {copied === i.code ? "Copied" : "Copy"}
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

      {/* API Keys */}
      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon" style={{ color: "var(--violet)" }}>
                <IconKey width={15} height={15} />
              </span>
              API Keys
            </div>
            <div className="card-desc">Programmatic tokens for CI/CD pipelines, SDK integrations, and automated runs</div>
          </div>
        </div>

        {onceKey && (
          <div
            className="once-key"
            style={{
              background: "rgba(109, 126, 242, 0.12)",
              border: "1px solid rgba(109, 126, 242, 0.35)",
              borderRadius: "var(--r-sm)",
              padding: "12px 16px",
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "var(--indigo)", fontWeight: 600, marginBottom: 4 }}>
                Secret API Key — copy it now; it cannot be shown again:
              </div>
              <code className="mono" style={{ fontSize: "13px", color: "var(--text)" }}>
                {onceKey}
              </code>
            </div>
            <button className="btn ghost small" onClick={() => copy(onceKey)}>
              {copied === onceKey ? <IconCheck width={13} height={13} /> : <IconCopy width={13} height={13} />}
              {copied === onceKey ? "Copied" : "Copy key"}
            </button>
          </div>
        )}

        <form
          className="inline-form"
          onSubmit={createKey}
          style={{ display: "flex", gap: "8px", marginBottom: 16 }}
        >
          <label htmlFor="new-key-name" className="sr-only">
            API key name
          </label>
          <input
            id="new-key-name"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key label (e.g. production-worker, ci-runner)"
            aria-label="API key name"
            style={{ flex: 1 }}
          />
          <button className="btn primary" disabled={!newKeyName.trim()}>
            Create Key
          </button>
        </form>

        {keys.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconKey width={18} height={18} />
            </span>
            No API keys generated yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Key Prefix</th>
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
                    <td className="mono muted">{k.prefix}…</td>
                    <td>
                      <span className="badge muted">{k.role}</span>
                    </td>
                    <td className="muted">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString() : "Never"}
                    </td>
                    <td>
                      {k.revoked_at ? (
                        <span className="badge status-cancelled">REVOKED</span>
                      ) : (
                        <span className="badge status-completed">ACTIVE</span>
                      )}
                    </td>
                    <td className="row-actions row-reveal">
                      {!k.revoked_at && (
                        <button
                          className={`btn small ${confirmRevokeKey === k.id ? "danger" : "ghost"}`}
                          onClick={() => revokeKey(k.id)}
                        >
                          {confirmRevokeKey === k.id ? "Confirm Revoke?" : "Revoke"}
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
