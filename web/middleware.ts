import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/lib/constants";

/**
 * Edge-middleware in front of every request.
 *
 *  - /api/v1/* (except public auth endpoints): the browser never holds the
 *    JWT in JS-visible storage for REST calls — it lives in an httpOnly cookie
 *    and is injected here as an `Authorization` header before the request is
 *    rewritten to the FastAPI backend.
 *  - Protected pages: redirect to /login when there is no session cookie.
 */
const PUBLIC_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/signup",
  "/api/v1/auth/signup/invite",
  "/api/v1/auth/firebase",
  "/health",
  "/ready",
];

function isProtectedPage(pathname: string): boolean {
  if (pathname === "/") return true;
  return ["/runs", "/usage", "/org"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(TOKEN_COOKIE)?.value;

  if (pathname.startsWith("/api/v1") && !PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    if (!token) return NextResponse.json({ detail: "Unauthorized" }, { status: 401 });
    const headers = new Headers(req.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return NextResponse.next({ request: { headers } });
  }

  if (isProtectedPage(pathname)) {
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/v1/:path*", "/runs/:path*", "/usage", "/org", "/"],
};
