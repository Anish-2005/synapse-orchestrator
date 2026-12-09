"use client";

import { useState } from "react";

import { clientFetch } from "@/lib/client";
import { asUtcTimestamp } from "@/lib/date";
import type { ApiKeyCreatedOut, ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";
import { EmptyState } from "./EmptyState";
import { NumberControl } from "./NumberControl";
import { SelectControl } from "./SelectControl";
import { IconCheck, IconCopy, IconKey } from "./icons";
import { IconUsers } from "./icons";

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
  const [savedSettings, setSavedSettings] = useState(org);
  const [inviteRole, setInviteRole] = useState("member");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [creatingKey, setCreatingKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmRevokeKey, setConfirmRevokeKey] = useState<string | null>(null);
  const [confirmRevokeInvite, setConfirmRevokeInvite] = useState<string | null>(null);
  const hasChanges = orgName.trim() !== savedSettings.name
    || Number(rateLimit) !== savedSettings.rate_limit_per_min
    || Number(maxConcurrent) !== savedSettings.max_concurrent_runs;

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !hasChanges) return;
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      const updated = await clientFetch<OrgOut>("/api/v1/org", {
        method: "PATCH",
        body: JSON.stringify({
          name: orgName.trim() || undefined,
          rate_limit_per_min: Number(rateLimit),
          max_concurrent_runs: Number(maxConcurrent),
        }),
      });
      setSavedSettings(updated);
      setOrgName(updated.name);
      setRateLimit(String(updated.rate_limit_per_min));
      setMaxConcurrent(String(updated.max_concurrent_runs));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingInvite) return;
    setError("");
    setCreatingInvite(true);
    try {
      const invite = await clientFetch<InviteOut>("/api/v1/org/invites", {
        method: "POST",
        body: JSON.stringify({ role: inviteRole }),
      });
      setInvites((prev) => [...prev, invite]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invite");
    } finally {
      setCreatingInvite(false);
    }
  };

  const revokeInvite = async (id: string) => {
    if (confirmRevokeInvite !== id) {
      setConfirmRevokeInvite(id);
      setTimeout(() => setConfirmRevokeInvite(null), 3000);
      return;
    }
    setConfirmRevokeInvite(null);
    setError("");
    try {
      await clientFetch(`/api/v1/org/invites/${id}`, { method: "DELETE" });
      setInvites((prev) => prev.filter((invite) => invite.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke invite");
    }
  };

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (creatingKey || !newKeyName.trim()) return;
    setCreatingKey(true);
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
    } finally {
      setCreatingKey(false);
    }
  };

  const revokeKey = async (id: string) => {
    if (confirmRevokeKey !== id) {
      setConfirmRevokeKey(id);
      setTimeout(() => setConfirmRevokeKey(null), 3000);
      return;
    }
    setConfirmRevokeKey(null);
    setError("");
    try {
      await clientFetch(`/api/v1/api-keys/${id}`, { method: "DELETE" });
      setKeys((prev) => prev.map((key) => key.id === id ? { ...key, revoked_at: new Date().toISOString() } : key));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke API key");
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setError("Clipboard unavailable. Select and copy the value manually.");
    }
  };

  const activeInvites = invites.filter((i) => !i.used_at && Date.parse(asUtcTimestamp(i.expires_at)) > Date.now());

  return (
    <>
      {error && (
        <div className="error org-error-banner" role="alert">
          {error}
        </div>
      )}

      <form className="org-card" id="general-settings" aria-labelledby="general-settings-heading" onSubmit={saveSettings} tabIndex={-1}>
        <div className="org-section-head">
          <h2 id="general-settings-heading">General settings</h2>
          <div className="toolbar">
            {saved && (
              <span className="org-saved-hint" role="status">
                <IconCheck width={12} height={12} /> Saved
              </span>
            )}
            <button type="submit" className="btn primary small" disabled={busy || !hasChanges}>
              {busy ? <><span className="spinner" /> Saving…</> : "Save changes"}
            </button>
          </div>
        </div>

        <div className="org-settings-grid">
          <div className="org-field">
            <label htmlFor="org-name-input" className="org-field-label">Workspace name</label>
            <input
              id="org-name-input"
              className="org-field-input"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              disabled={busy}
              required
            />
          </div>
          <div className="org-field">
            <label htmlFor="rate-limit-input" className="org-field-label">Requests per minute</label>
            <NumberControl
              id="rate-limit-input"
              label="requests per minute"
              min={1}
              max={10000}
              value={rateLimit}
              onValueChange={setRateLimit}
              disabled={busy}
            />
          </div>
          <div className="org-field">
            <label htmlFor="max-concurrent-input" className="org-field-label">Max concurrent runs</label>
            <NumberControl
              id="max-concurrent-input"
              label="max concurrent runs"
              min={1}
              max={100}
              value={maxConcurrent}
              onValueChange={setMaxConcurrent}
              disabled={busy}
            />
          </div>
        </div>
      </form>

      <section className="org-card" id="team-invites" aria-labelledby="invites-heading" tabIndex={-1}>
        <div className="org-section-head">
          <h2 id="invites-heading">Team invites</h2>
          <form className="org-invite-actions" onSubmit={createInvite}>
            <label htmlFor="invite-role" className="sr-only">Invite role</label>
            <SelectControl id="invite-role" value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} disabled={creatingInvite}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </SelectControl>
            <button type="submit" className="btn small" disabled={creatingInvite}>
              {creatingInvite ? "Creating…" : "Create invite"}
            </button>
          </form>
        </div>

        {activeInvites.length === 0 ? (
          <EmptyState layout="inline" icon={<IconUsers />} title="No active invitations"
            description="New invites appear here after you create them." />
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable active team invites">
            <table className="table" aria-label="Active team invites">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Role</th>
                  <th>Expires</th>
                  <th className="row-actions"><span className="sr-only">Actions</span></th>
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
                      {new Date(asUtcTimestamp(i.expires_at)).toLocaleDateString("en", {
                        month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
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
                        {confirmRevokeInvite === i.id ? "Confirm revoke" : "Revoke"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="org-card" id="api-keys" aria-labelledby="api-keys-heading" tabIndex={-1}>
        <div className="org-section-head">
          <h2 id="api-keys-heading">API keys</h2>
          <form className="org-key-form" onSubmit={createKey}>
            <label htmlFor="new-key-name" className="sr-only">API key label</label>
            <input
              id="new-key-name"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key label"
              disabled={creatingKey}
              required
            />
            <button type="submit" className="btn small" disabled={creatingKey || !newKeyName.trim()}>
              {creatingKey ? "Creating…" : "Create key"}
            </button>
          </form>
        </div>

        {/* Once-shown secret key reveal */}
        {onceKey && (
          <div className="org-secret-reveal">
            <div className="org-secret-label">
              <IconKey width={12} height={12} />
              Copy this secret key now. It is shown only once.
            </div>
            <div className="org-secret-row">
              <code className="org-secret-code">{onceKey}</code>
              <button className="btn ghost small" onClick={() => copy(onceKey)}>
                {copied === onceKey ? <><IconCheck width={12} height={12} /> Copied</> : <><IconCopy width={12} height={12} /> Copy</>}
              </button>
            </div>
          </div>
        )}

        {keys.length === 0 ? (
          <EmptyState layout="inline" icon={<IconKey />} title="No API keys"
            description="Create a key to connect tools and services to this workspace." />
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable workspace API keys">
            <table className="table" aria-label="Workspace API keys">
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Prefix</th>
                  <th>Role</th>
                  <th>Last Used</th>
                  <th>Status</th>
                  <th className="row-actions"><span className="sr-only">Actions</span></th>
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
                        ? new Date(asUtcTimestamp(k.last_used_at)).toLocaleString("en", {
                            month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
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
