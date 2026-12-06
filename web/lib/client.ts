"use client";

import { API_URL, WS_TOKEN_KEY, WS_URL } from "./constants";
import { extractDetailMessage } from "./errors";
import type { TokenOut } from "./types";

export { extractDetailMessage };

export function getWsToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(WS_TOKEN_KEY);
}

export function setWsToken(token: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(WS_TOKEN_KEY, token);
}

export function clearWsToken(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(WS_TOKEN_KEY);
}

export function wsUrl(runId: string): string {
  const token = getWsToken() ?? "";
  const origin = WS_URL || window.location.origin.replace(/^http/, "ws");
  return `${origin}/api/v1/runs/${runId}/stream?token=${encodeURIComponent(token)}`;
}

export function apiBase(): string {
  return API_URL;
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
): Promise<TokenOut> {
  return submitCredentials("firebase", { id_token: idToken, ...extra });
}

export function submitCredentials(
  action: "login" | "signup" | "signup/invite" | "firebase",
  credentials: Record<string, string>
): Promise<TokenOut> {
  return clientFetch<TokenOut>(`/api/auth/${action}`, {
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
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/account-exists-with-different-credential":
      return "This email is already used by a different sign-in method.";
    case "auth/network-request-failed":
      return "Network error — check your connection.";
    default:
      return err instanceof Error ? err.message : "Authentication failed";
  }
}

/**
 * Same-origin fetch: the browser sends the httpOnly cookie, middleware turns it
 * into `Authorization: Bearer`, and next.config rewrites proxy to the backend.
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
