import Link from "next/link";

import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <Link href="/" aria-label="Synapse home"><Brand /></Link>
        <ThemeToggle />
      </header>
      <main className="auth-centered">{children}</main>
    </div>
  );
}
