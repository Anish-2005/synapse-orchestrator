"use client";

import { API_URL, WS_TOKEN_KEY, WS_URL } from "./constants";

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
  return `${WS_URL}/api/v1/runs/${runId}/stream?token=${encodeURIComponent(token)}`;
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
      const body = (await res.json()) as { detail?: string };
      detail = body.detail ?? detail;
    } catch {
      /* keep statusText */
    }
    throw new ClientError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
