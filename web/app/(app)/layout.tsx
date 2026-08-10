import { Sidebar } from "@/components/Sidebar";
import { requireSession } from "@/lib/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession();
  return (
    <div className="shell">
      <Sidebar user={user} />
      <main className="content">{children}</main>
    </div>
  );
}
