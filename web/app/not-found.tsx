import Link from "next/link";

import { IconArrowLeft, IconSearch } from "@/components/icons";

export default function NotFound() {
  return (
    <section className="terminal-state" aria-labelledby="missing-title">
      <span className="empty-icon"><IconSearch /></span>
      <h1 id="missing-title">Page not found</h1>
      <p>This page may have moved, or you may no longer have access to it.</p>
      <div className="toolbar">
        <Link href="/runs" className="btn primary"><IconArrowLeft width={15} height={15} /> Back to runs</Link>
      </div>
    </section>
  );
}
