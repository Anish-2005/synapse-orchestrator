import Link from "next/link";
import Image from "next/image";

import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-art" aria-hidden="true">
        <Image src="/auth-workflow-cover.png" alt="" fill priority sizes="(max-width: 820px) 100vw, 46vw" />
      </aside>
      <section className="auth-panel">
        <header className="auth-topbar">
          <Link href="/" aria-label="Synapse home"><Brand /></Link>
          <ThemeToggle />
        </header>
        <main className="auth-centered">{children}</main>
      </section>
    </div>
  );
}
