import { backendProbe } from "@/lib/backend";

export function GET() {
  return backendProbe("/health");
}
