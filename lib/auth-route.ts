import "server-only";

import { NextRequest, NextResponse } from "next/server";

import { backendFetch } from "./backend";
import { TOKEN_COOKIE } from "./constants";

export async function createSession(request: NextRequest, action: "login" | "signup" | "signup/invite" | "firebase") {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/json") {
    return NextResponse.json({ detail: "Expected a JSON request" }, { status: 415 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid JSON request" }, { status: 400 });
  }

  try {
    const result = await backendFetch(`/api/v1/auth/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const data = await result.json();
    if (!result.ok) return NextResponse.json(data, { status: result.status });

    const response = NextResponse.json({ user: data.user }, {
      status: result.status,
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(TOKEN_COOKIE, data.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: data.expires_in,
    });
    return response;
  } catch {
    return NextResponse.json({ detail: "Authentication is temporarily unavailable. Please try again." }, { status: 503 });
  }
}
