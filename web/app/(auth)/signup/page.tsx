"use client";

import { createUserWithEmailAndPassword } from "firebase/auth";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { exchangeFirebaseToken, firebaseErrorMessage, submitCredentials } from "@/lib/client";
import { firebaseEnabled, firebasePasswordEnabled, getFirebaseAuth, googleIdToken } from "@/lib/firebase";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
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
  const [pending, setPending] = useState<"password" | "google" | null>(null);

  const complete = () => {
    router.push("/runs");
    router.refresh();
  };

  const firebaseSignup = async (idToken: string) => {
    const invite = inviteCode.trim();
    const organization = orgName.trim();
    await exchangeFirebaseToken(idToken, invite
      ? { invite_code: invite }
      : { org_name: organization || undefined });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPending("password");
    try {
      if (firebasePasswordEnabled) {
        const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        await firebaseSignup(await cred.user.getIdToken());
      } else {
        const code = inviteCode.trim();
        const credentials = { email: email.trim(), password, name: name.trim() };
        if (code) {
          await submitCredentials("signup/invite", { ...credentials, code });
        } else {
          await submitCredentials("signup", { ...credentials, org_name: orgName.trim() });
        }
      }
      complete();
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const signUpWithGoogle = async () => {
    setError("");
    setPending("google");
    try {
      await firebaseSignup(await googleIdToken());
      complete();
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const toggle = (
    <div style={{ position: "relative" }}>
      <input
        type={show ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        minLength={firebasePasswordEnabled ? 6 : 8}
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
        <span className="field-hint">At least {firebasePasswordEnabled ? 6 : 8} characters</span>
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
      <button className="btn primary" disabled={pending !== null}>
        {pending === "password" ? (
          <>
            <span className="spinner" /> Creating…
          </>
        ) : (
          "Create account"
        )}
      </button>
      {firebaseEnabled && (
        <GoogleSignInButton busy={pending === "google"} disabled={pending !== null} onClick={signUpWithGoogle} />
      )}
      <p className="auth-switch">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </motion.form>
  );
}
