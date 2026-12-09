import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { IconArrowLeft, IconSearch } from "@/components/icons";

export default function NotFound() {
  return (
    <EmptyState layout="page" icon={<IconSearch />} title="Page not found" description="Check the address or return to your workspace.">
      <Link href="/runs" className="btn primary"><IconArrowLeft width={15} height={15} /> Back to runs</Link>
    </EmptyState>
  );
}
