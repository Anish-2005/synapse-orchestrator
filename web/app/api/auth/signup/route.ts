import { NextRequest, NextResponse } from "next/server";

import { API_URL, TOKEN_COOKIE } from "@/lib/constants";

async function proxy(target: string, body: unknown) {
  const res = await fetch(`${API_URL}${target}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const response = NextResponse.json(data);
  response.cookies.set(TOKEN_COOKIE, data.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return proxy("/api/v1/auth/signup", body);
}
