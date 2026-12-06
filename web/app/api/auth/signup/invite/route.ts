import type { NextRequest } from "next/server";

import { createSession } from "@/lib/auth-route";

export function POST(request: NextRequest) {
  return createSession(request, "signup/invite");
}
