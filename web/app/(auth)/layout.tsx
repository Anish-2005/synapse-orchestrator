import Image from "next/image";
import Link from "next/link";

import artwork from "@/assets/sign-in.webp";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-art">
        <Image src={artwork} alt="" fill priority sizes="(max-width: 860px) 1px, 50vw" unoptimized />
        <div className="auth-art-copy">
          <Link href="/" className="auth-brand" aria-label="Synapse home"><Brand /></Link>
          <div>
            <p className="auth-art-title">Coordinate agents.<br />Review their work.</p>
            <p className="auth-art-desc">Run multi-agent workflows with a trace of every step.</p>
          </div>
        </div>
      </aside>
      <div className="auth-main">
        <header className="auth-topbar">
          <Link href="/" className="auth-mobile-brand" aria-label="Synapse home"><Brand /></Link>
          <ThemeToggle />
        </header>
        <main className="auth-centered">{children}</main>
      </div>
    </div>
  );
}
