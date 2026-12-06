import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { API_URL, TOKEN_COOKIE } from "./constants";
import { extractDetailMessage } from "./errors";
import type {
  ApiKeyOut,
  InviteOut,
  OrgOut,
  RunDetailOut,
  RunListOut,
  SynapseEvent,
  UsageSummaryOut,
  UserOut,
} from "./types";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function backend<T>(path: string, init?: RequestInit): Promise<T> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let detail: string = res.statusText;
    try {
      const body = await res.json();
      detail = extractDetailMessage(body, res.statusText);
    } catch {
      /* keep statusText */
    }
    throw new ApiError(res.status, detail);
  }
  return (await res.json()) as T;
}

export async function hasSession(): Promise<boolean> {
  return Boolean((await cookies()).get(TOKEN_COOKIE)?.value);
}

export async function getSession(): Promise<UserOut | null> {
  try {
    const token = (await cookies()).get(TOKEN_COOKIE)?.value;
    if (!token) return null;
    const res = await fetch(`${API_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as UserOut;
  } catch {
    return null;
  }
}

/** Guards a page: throws notFound() semantics are left to callers via redirect(). */
export async function requireSession(): Promise<UserOut> {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}

export const fetchRuns = (status?: string, search?: string, page = 1) => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (search) params.set("search", search);
  params.set("page", String(page));
  const qs = params.toString();
  return backend<RunListOut>(`/api/v1/runs${qs ? `?${qs}` : ""}`);
};

export const fetchRun = (id: string) => backend<RunDetailOut>(`/api/v1/runs/${id}`);

export const fetchEvents = (id: string, after = 0) =>
  backend<SynapseEvent[]>(`/api/v1/runs/${id}/events?after_id=${after}`);

export const fetchUsage = (days = 30) => backend<UsageSummaryOut>(`/api/v1/usage/summary?days=${days}`);

export const fetchOrg = () => backend<OrgOut>("/api/v1/org");

export const fetchInvites = () => backend<InviteOut[]>("/api/v1/org/invites");

export const fetchApiKeys = () => backend<ApiKeyOut[]>("/api/v1/api-keys");
