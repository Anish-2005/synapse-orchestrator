import { backendProbe } from "@/lib/backend";

export function GET() {
  return backendProbe("/ready");
}
