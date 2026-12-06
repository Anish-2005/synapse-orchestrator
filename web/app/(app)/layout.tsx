import { PageTransition } from "@/components/PageTransition";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { requireSession } from "@/lib/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession();
  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <WorkspaceHeader user={user} />
      <main id="main-content" className="content" tabIndex={-1}>
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  );
}
