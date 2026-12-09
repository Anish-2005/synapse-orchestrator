import { handleCallback } from "@vercel/queue";

import { backendFetch } from "@/lib/backend";

export const maxDuration = 300;

export const POST = handleCallback<{ run_id: string }>(async (job) => {
  const response = await backendFetch("/internal/execute-run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(job),
    signal: AbortSignal.timeout(270_000),
  });
  if (!response.ok) throw new Error(`Run worker returned HTTP ${response.status}`);
});
