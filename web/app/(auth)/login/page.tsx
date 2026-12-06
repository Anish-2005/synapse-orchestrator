"use client";

import { signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { firebaseEnabled, firebasePasswordEnabled, getFirebaseAuth, googleIdToken } from "@/lib/firebase";
import { exchangeFirebaseToken, firebaseErrorMessage, submitCredentials } from "@/lib/client";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { IconEye, IconEyeOff } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"password" | "google" | null>(null);

  const complete = () => {
    router.push("/runs");
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPending("password");
    try {
      if (firebasePasswordEnabled) {
        const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        await exchangeFirebaseToken(await cred.user.getIdToken());
      } else {
        await submitCredentials("login", { email: email.trim(), password });
      }
      complete();
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const signInWithGoogle = async () => {
    setError("");
    setPending("google");
    try {
      await exchangeFirebaseToken(await googleIdToken());
      complete();
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setPending(null);
    }
  };

  return (
    <form className="auth-card" onSubmit={submit} aria-labelledby="auth-title">
      <div className="auth-header">
        <h1 className="auth-title" id="auth-title">Sign in to Synapse</h1>
        <p className="auth-sub">Access your workspace and pick up where you left off.</p>
      </div>
      <div className="auth-field">
        <label htmlFor="auth-email">Email</label>
        <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <div className="auth-field">
        <label htmlFor="auth-password">Password</label>
        <div className="password-control">
          <input id="auth-password" type={show ? "text" : "password"} value={password}
            onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
            required />
          <button type="button" className="btn ghost icon" aria-controls="auth-password"
            aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((value) => !value)}>
            {show ? <IconEyeOff width={16} height={16} /> : <IconEye width={16} height={16} />}
          </button>
        </div>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn primary" disabled={pending !== null}>
        {pending === "password" ? <><span className="spinner" aria-hidden="true" /> Signing in…</> : "Sign in"}
      </button>
      {firebaseEnabled && (
        <>
          <div className="auth-separator"><span>or</span></div>
          <GoogleSignInButton busy={pending === "google"} disabled={pending !== null} onClick={signInWithGoogle} />
        </>
      )}
      <p className="auth-switch">New to Synapse? <Link href="/signup" className="link">Create an account</Link></p>
    </form>
  );
}
