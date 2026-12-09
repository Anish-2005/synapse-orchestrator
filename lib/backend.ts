import "server-only";

import { createHmac } from "node:crypto";

export function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (process.env.VERCEL !== "1") {
    const origin = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    return fetch(new URL(path, origin), { ...init, cache: "no-store" });
  }

  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const hostname = process.env.VERCEL_ENV === "production" && !bypass
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
    : process.env.VERCEL_URL;
  const secret = process.env.JWT_SECRET;
  if (!hostname || !secret) throw new Error("Missing Vercel backend configuration");

  const target = new URL(path, "http://backend");
  const url = new URL("/api/backend", `https://${hostname}`);
  url.search = target.search;

  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  headers.set("x-synapse-backend-path", target.pathname);
  headers.set("x-synapse-backend-signature", createHmac("sha256", secret)
    .update(`synapse-backend-v1\n${method}\n${target.pathname}\n${url.search.slice(1)}`)
    .digest("hex"));
  if (bypass) headers.set("x-vercel-protection-bypass", bypass);

  return fetch(url, { ...init, headers, cache: "no-store", redirect: "manual" });
}

export async function backendProbe(path: "/health" | "/ready"): Promise<Response> {
  try {
    const response = await backendFetch(path, { signal: AbortSignal.timeout(10_000) });
    if (response.headers.get("content-type")?.includes("application/json")) {
      return Response.json(await response.json(), {
        status: response.status,
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch {
    // A timeout or connection failure means the backend is unavailable.
  }
  return Response.json({ status: "unavailable" }, { status: 503 });
}
