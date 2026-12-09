"use client";

import { createUserWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { exchangeFirebaseToken, firebaseErrorMessage, submitCredentials } from "@/lib/client";
import { firebaseEnabled, firebasePasswordEnabled, getFirebaseAuth, googleIdToken } from "@/lib/firebase";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { IconEye, IconEyeOff } from "@/components/icons";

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

  const minimumPasswordLength = firebasePasswordEnabled ? 6 : 8;
  const joiningWithInvite = Boolean(inviteCode.trim());

  return (
    <form className="auth-card" onSubmit={submit} aria-labelledby="auth-title">
      <div className="auth-header">
        <h1 className="auth-title" id="auth-title">Create an account</h1>
        <p className="auth-sub">Set up a new workspace or join your team with an invite.</p>
      </div>
      <div className="auth-fields">
        <div className="auth-field">
          <label htmlFor="auth-name">Name</label>
          <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
        </div>
        <div className="auth-field">
          <label htmlFor="auth-email">Email</label>
          <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor="auth-password">Password</label>
        <div className="control-frame password-control">
          <input id="auth-password" type={show ? "text" : "password"} value={password}
            onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
            minLength={minimumPasswordLength} maxLength={128} aria-describedby="password-hint" required />
          <button type="button" className="control-action" aria-controls="auth-password"
            aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((value) => !value)}>
            {show ? <IconEyeOff width={16} height={16} /> : <IconEye width={16} height={16} />}
          </button>
        </div>
        <span className="field-hint" id="password-hint">At least {minimumPasswordLength} characters</span>
      </div>
      <div className="auth-fields">
        <div className="auth-field">
          <label htmlFor="organization-name">Workspace name</label>
          <input id="organization-name" value={orgName} onChange={(e) => setOrgName(e.target.value)}
            autoComplete="organization" maxLength={120} disabled={joiningWithInvite} required={!joiningWithInvite}
            aria-describedby={joiningWithInvite ? "organization-hint" : undefined} />
          {joiningWithInvite && <span className="field-hint" id="organization-hint">Provided by your invite</span>}
        </div>
        <div className="auth-field">
          <label htmlFor="invite-code">Invite code <span className="field-hint">(optional)</span></label>
          <input id="invite-code" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} maxLength={64} spellCheck={false} />
        </div>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn primary" disabled={pending !== null}>
        {pending === "password" ? <><span className="spinner" aria-hidden="true" /> Creating account…</> : "Create account"}
      </button>
      {firebaseEnabled && (
        <>
          <div className="auth-separator"><span>or</span></div>
          <GoogleSignInButton busy={pending === "google"} disabled={pending !== null} onClick={signUpWithGoogle} />
        </>
      )}
      <p className="auth-switch">Already have an account? <Link href="/login" className="link">Sign in</Link></p>
    </form>
  );
}
