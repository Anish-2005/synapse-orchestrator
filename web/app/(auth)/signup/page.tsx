"use client";

import { createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { exchangeFirebaseToken, firebaseErrorMessage, setWsToken, submitCredentials } from "@/lib/client";
import { firebaseEnabled, getFirebaseAuth, googleProvider } from "@/lib/firebase";
import { IconEye, IconEyeOff } from "@/components/icons";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const complete = (token: string) => {
    setWsToken(token);
    router.push("/runs");
    router.refresh();
  };

  const firebaseSignup = async (idToken: string) => {
    const invite = inviteCode.trim();
    const token = await exchangeFirebaseToken(idToken, invite
      ? { invite_code: invite }
      : { org_name: orgName.trim() || `${name.trim() || email.split("@")[0]}'s Org` });
    complete(token.access_token);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (firebaseEnabled) {
        const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        await firebaseSignup(await cred.user.getIdToken());
      } else {
        const code = inviteCode.trim();
        const credentials = { email: email.trim(), password, name: name.trim() };
        const token = code
          ? await submitCredentials("signup/invite", { ...credentials, code })
          : await submitCredentials("signup", { ...credentials, org_name: orgName.trim() });
        complete(token.access_token);
      }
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
      const cred = await signInWithPopup(getFirebaseAuth(), googleProvider);
      await firebaseSignup(await cred.user.getIdToken());
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (
    <div style={{ position: "relative" }}>
      <input
        type={show ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        minLength={firebaseEnabled ? 6 : 8}
        maxLength={128}
        required
        style={{ width: "100%", paddingRight: 40 }}
      />
      <button
        type="button"
        className="btn ghost icon"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent" }}
      >
        {show ? <IconEyeOff width={15} height={15} /> : <IconEye width={15} height={15} />}
      </button>
    </div>
  );

  return (
    <motion.form
      className="card auth-card"
      onSubmit={submit}
      initial={{ opacity: 0, y: 16, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, ease: EASE }}
    >
      <div className="auth-header">
        <h1 className="auth-title">Create an account</h1>
        <p className="auth-sub">Enter your details to provision a workspace</p>
      </div>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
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
        {toggle}
        <span className="field-hint">At least {firebaseEnabled ? 6 : 8} characters</span>
      </label>
      <label>
        Organization {inviteCode.trim() ? "(joined via invite)" : ""}
        <input
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Acme Inc"
          maxLength={120}
          disabled={Boolean(inviteCode.trim())}
          required={!inviteCode.trim()}
        />
      </label>
      <label>
        Invite code <span className="hint">(optional — join an existing team)</span>
        <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} maxLength={64} />
      </label>
      {error && (
        <div className="error" role="alert" style={{ background: "var(--red-soft)", border: "1px solid rgba(244,122,134,0.3)", padding: "9px 12px", borderRadius: 8 }}>
          {error}
        </div>
      )}
      <button className="btn primary" disabled={busy}>
        {busy ? (
          <>
            <span className="spinner" /> Creating…
          </>
        ) : (
          "Create account"
        )}
      </button>
      {firebaseEnabled && <><div className="divider">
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
      </button></>}
      <p className="auth-switch">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </motion.form>
  );
}
