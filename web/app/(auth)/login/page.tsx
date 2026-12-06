"use client";

import { signInWithEmailAndPassword } from "firebase/auth";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { firebaseEnabled, firebasePasswordEnabled, getFirebaseAuth, googleIdToken } from "@/lib/firebase";
import { exchangeFirebaseToken, firebaseErrorMessage, submitCredentials } from "@/lib/client";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { IconEye, IconEyeOff } from "@/components/icons";

const EASE = [0.16, 1, 0.3, 1] as const;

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
    <motion.form
      className="card auth-card"
      onSubmit={submit}
      initial={{ opacity: 0, y: 16, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, ease: EASE }}
    >
      <div className="auth-header">
        <h1 className="auth-title">Sign in to Synapse</h1>
        <p className="auth-sub">Enter your credentials below</p>
      </div>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoFocus
          required
        />
      </label>
      <label>
        Password
        <div style={{ position: "relative" }}>
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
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
      </label>
      {error && (
        <div className="error" role="alert" style={{ background: "var(--red-soft)", border: "1px solid rgba(244,122,134,0.3)", padding: "9px 12px", borderRadius: 8 }}>
          {error}
        </div>
      )}
      <button className="btn primary" disabled={pending !== null}>
        {pending === "password" ? (
          <>
            <span className="spinner" /> Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </button>
      {firebaseEnabled && (
        <GoogleSignInButton busy={pending === "google"} disabled={pending !== null} onClick={signInWithGoogle} />
      )}
      <p className="auth-switch">
        No account?{" "}
        <Link href="/signup" className="link">
          Create an organization
        </Link>
      </p>
    </motion.form>
  );
}
