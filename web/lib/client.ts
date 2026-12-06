"use client";

import { WS_URL } from "./constants";
import { extractDetailMessage } from "./errors";
import type { UserOut } from "./types";

export { extractDetailMessage };

export function wsUrl(runId: string): string {
  const origin = WS_URL || window.location.origin.replace(/^http/, "ws");
  return `${origin}/api/v1/runs/${encodeURIComponent(runId)}/stream`;
}

export class ClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function exchangeFirebaseToken(
  idToken: string,
  extra?: { org_name?: string; invite_code?: string }
): Promise<{ user: UserOut }> {
  return submitCredentials("firebase", { id_token: idToken, ...extra });
}

export function submitCredentials(
  action: "login" | "signup" | "signup/invite" | "firebase",
  credentials: Record<string, string>
): Promise<{ user: UserOut }> {
  return clientFetch<{ user: UserOut }>(`/api/auth/${action}`, {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function firebaseErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
      return "An account with that email already exists.";
    case "auth/weak-password":
      return "Password is too weak — use at least 6 characters.";
    case "auth/popup-blocked":
      return "Allow pop-ups for Synapse, then try Google sign-in again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/unauthorized-domain":
      return "This address is missing from the Firebase authorized domains.";
    case "auth/account-exists-with-different-credential":
      return "This email already uses a different sign-in method.";
    case "auth/network-request-failed":
      return "Network error — check your connection.";
    default:
      return err instanceof Error ? err.message : "Authentication failed";
  }
}

/**
 * The browser sends the session cookie to the Next.js proxy, which supplies
 * an Authorization header to the API route handler.
 */
export async function clientFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let detail: string = res.statusText;
    try {
      const body = await res.json();
      detail = extractDetailMessage(body, res.statusText);
    } catch {
      /* keep statusText */
    }
    throw new ClientError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
