import Link from "next/link";

import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WorkflowDrawing } from "@/components/WorkflowDrawing";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <Link href="/" aria-label="Synapse home"><Brand /></Link>
        <ThemeToggle />
      </header>
      <main className="auth-centered">
        {children}
        <figure className="auth-workflow">
          <WorkflowDrawing />
          <figcaption><span>Task</span><span>Agents</span><span>Review</span></figcaption>
        </figure>
      </main>
    </div>
  );
}
