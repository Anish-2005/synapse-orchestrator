"use client";

import { createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { exchangeFirebaseToken, firebaseErrorMessage, setWsToken } from "@/lib/client";
import { auth, googleProvider } from "@/lib/firebase";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const complete = async (idToken: string, extra?: { org_name?: string; invite_code?: string }) => {
    const tok = await exchangeFirebaseToken(idToken, extra);
    setWsToken(tok.access_token);
    router.push("/runs");
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const invite = inviteCode.trim();
      await complete(await cred.user.getIdToken(), invite
        ? { invite_code: invite }
        : { org_name: orgName.trim() || `${name.trim() || email.split("@")[0]}'s Org` });
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError("");
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const invite = inviteCode.trim();
      await complete(await cred.user.getIdToken(), invite
        ? { invite_code: invite }
        : { org_name: orgName.trim() || `${name.trim() || email.split("@")[0]}'s Org` });
    } catch (err) {
      setError(firebaseErrorMessage(err));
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
          minLength={6}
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
      <div className="divider">
        <span>or</span>
      </div>
      <button type="button" className="btn google" onClick={google} disabled={busy}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z"
          />
        </svg>
        Continue with Google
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
