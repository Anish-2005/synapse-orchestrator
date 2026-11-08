import { OrgAdminPanel } from "@/components/OrgAdminPanel";
import { IconBuilding, IconShield } from "@/components/icons";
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
            <h1 className="page-title">Organization</h1>
            <p className="page-desc">Workspace settings, members, and credentials.</p>
          </div>
        </header>
        <section className="card org-card">
          <div className="org-access-denied">
            <span className="org-denied-icon">
              <IconShield width={20} height={20} />
            </span>
            <p className="org-denied-title">Restricted access</p>
            <p className="org-denied-sub">This area is only accessible to organization administrators.</p>
          </div>
        </section>
      </div>
    );
  }

  const memberCount = org.members.length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="page-title">{org.name}</h1>
          <p className="page-desc">Workspace settings, members, and API credentials.</p>
        </div>
      </header>

      {/* Admin controls: settings, invites, API keys */}
      <OrgAdminPanel org={org} invites={invites} keys={keys} />

      {/* Members roster */}
      <section className="card org-card">
        <div className="card-head">
          <div className="card-title">
            <span className="card-title-icon">
              <IconBuilding width={14} height={14} />
            </span>
            Members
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
                      <span className="member-info">
                        <span className="member-name">{m.name || "—"}</span>
                        <span className="member-email">{m.email}</span>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={`role-pill${m.role === "admin" ? " role-admin" : ""}`}>
                      {m.role}
                    </span>
                  </td>
                  <td className="muted mono" style={{ fontSize: 12 }}>
                    {new Date(m.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
