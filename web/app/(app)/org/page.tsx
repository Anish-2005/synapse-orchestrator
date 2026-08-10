import { OrgAdminPanel } from "@/components/OrgAdminPanel";
import { StatusBadge } from "@/components/StatusBadge";
import { ApiError, fetchApiKeys, fetchInvites, fetchOrg } from "@/lib/server";
import type { ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrgPage() {
  let org: OrgOut | null = null;
  let invites: InviteOut[] = [];
  let keys: ApiKeyOut[] = [];

  try {
    [org, invites, keys] = await Promise.all([fetchOrg(), fetchInvites(), fetchApiKeys()]);
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 403)) throw err;
  }

  if (!org) {
    return (
      <div className="page">
        <header className="page-head">
          <h1>Organization</h1>
        </header>
        <section className="card">
          <p className="empty">This area is restricted to organization administrators.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">Administration</div>
          <h1>Organization</h1>
          <p className="sub">Settings, members, invites, and API keys.</p>
        </div>
      </header>

      <OrgAdminPanel org={org} invites={invites} keys={keys} />

      <section className="card">
        <div className="card-head">
          <h2>Members</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {org.members.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td className="mono">{m.email}</td>
                  <td>
                    <span className={`badge ${m.role === "admin" ? "admin" : "muted"}`}>{m.role}</span>
                  </td>
                  <td className="muted">{new Date(m.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
