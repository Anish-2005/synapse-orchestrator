export const API_URL =
  process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ??
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/^http/, "ws");

export const TOKEN_COOKIE = "synapse_token";

/**
 * The backend WebSocket handshake authenticates via `?token=` query param.
 * The httpOnly cookie is invisible to JS, so the raw JWT is mirrored into
 * sessionStorage on login purely for building WS URLs. REST calls never use
 * it (middleware injects Authorization from the cookie instead).
 */
export const WS_TOKEN_KEY = "synapse_ws_token";
