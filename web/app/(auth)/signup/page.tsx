"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { setWsToken } from "@/lib/client";
import type { TokenOut } from "@/lib/types";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const invite = inviteCode.trim();
      const endpoint = invite ? "/api/auth/signup/invite" : "/api/auth/signup";
      const body = invite
        ? { code: invite, name, email, password }
        : { name, email, password, org_name: orgName.trim() || "My Org" };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as TokenOut & { detail?: string };
      if (!res.ok) {
        setError(data.detail ?? "Signup failed");
        return;
      }
      setWsToken(data.access_token);
      router.push("/runs");
      router.refresh();
    } catch {
      setError("Signup failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card auth-card" onSubmit={submit}>
      <div className="auth-brand">
        <span className="brand-mark">◆</span>
        <span className="brand-name">SYNAPSE</span>
      </div>
      <h1>Create account</h1>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
      </label>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <label>
        Organization {inviteCode.trim() ? "(joined via invite)" : ""}
        <input
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Acme Inc"
          disabled={Boolean(inviteCode.trim())}
          required={!inviteCode.trim()}
        />
      </label>
      <label>
        Invite code <span className="hint">(optional — join an existing team)</span>
        <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="…" />
      </label>
      {error && <div className="error">{error}</div>}
      <button className="btn primary" disabled={busy}>
        {busy ? "Creating…" : "Create account"}
      </button>
      <p className="auth-switch">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </form>
  );
}
