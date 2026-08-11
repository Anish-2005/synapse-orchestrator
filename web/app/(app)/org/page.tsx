import { OrgAdminPanel } from "@/components/OrgAdminPanel";
import { IconBuilding, IconUsers } from "@/components/icons";
import { ApiError, fetchApiKeys, fetchInvites, fetchOrg } from "@/lib/server";
import type { ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";

export const dynamic = "force-dynamic";

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase() || "?";
}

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
          <div>
            <div className="page-eyebrow">Administration</div>
            <h1>Organization</h1>
          </div>
        </header>
        <section className="card">
          <div className="empty">
            <span className="empty-icon">
              <IconBuilding width={18} height={18} />
            </span>
            This area is restricted to organization administrators.
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="page-eyebrow">Administration</div>
          <h1>{org.name}</h1>
          <p className="sub">Settings, members, invites, and API keys.</p>
        </div>
      </header>

      <OrgAdminPanel org={org} invites={invites} keys={keys} />

      <section className="card">
        <div className="card-head">
          <div>
            <div className="card-title">
              <span className="card-title-icon">
                <IconUsers width={15} height={15} />
              </span>
              Members
            </div>
            <div className="card-desc">{org.members.length} people in the workspace</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {org.members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="member-row">
                      <span className="member-avatar">{initials(m.name || m.email || "?")}</span>
                      <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span>{m.name}</span>
                        <span className="mono muted" style={{ fontSize: 11 }}>
                          {m.email}
                        </span>
                      </span>
                    </span>
                  </td>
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
