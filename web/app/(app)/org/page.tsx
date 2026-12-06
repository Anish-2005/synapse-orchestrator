import { OrgAdminPanel } from "@/components/OrgAdminPanel";
import { IconBuilding, IconKey, IconSettings, IconShield, IconUsers } from "@/components/icons";
import { ApiError, fetchApiKeys, fetchInvites, fetchOrg } from "@/lib/server";
import { asUtcTimestamp } from "@/lib/date";
import type { ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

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
      <div className="page settings-page">
        <header className="page-head">
          <div>
            <h1 className="page-title">Workspace settings</h1>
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

  return (
    <div className="page settings-page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Workspace settings</h1>
        </div>
      </header>

      <div className="settings-layout">
        <aside className="settings-index">
          <div className="workspace-overview">
            <svg viewBox="0 0 30 30" width="30" height="30" fill="none" aria-hidden="true">
              <path d="M15 3 26 9v12l-11 6-11-6V9l11-6Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
              <path d="m4 9 11 6 11-6M15 15v12M15 3v12m-11 6 11-6 11 6" stroke="currentColor" strokeWidth="1.15" opacity=".72" />
              <circle cx="15" cy="15" r="2" fill="currentColor" />
            </svg>
            <span>Workspace</span>
            <strong>{org.name}</strong>
          </div>
          <nav aria-label="Settings sections">
            <a href="#general-settings"><IconSettings width={16} height={16} /> General</a>
            <a href="#team-invites"><IconUsers width={16} height={16} /> Team invites</a>
            <a href="#api-keys"><IconKey width={16} height={16} /> API keys</a>
            <a href="#workspace-members"><IconBuilding width={16} height={16} /> Members</a>
          </nav>
        </aside>
        <div className="settings-body">
          <OrgAdminPanel org={org} invites={invites} keys={keys} />
          <section className="card org-card" id="workspace-members" aria-labelledby="members-heading">
            <div className="card-head">
              <h2 className="card-title" id="members-heading">
                Members
              </h2>
              <span className="muted">{org.members.length} {org.members.length === 1 ? "member" : "members"}</span>
            </div>
            <div className="table-wrap">
              <table className="table" aria-label="Workspace members">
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
                      <td className="muted mono">
                        {new Date(asUtcTimestamp(m.created_at)).toLocaleDateString("en", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "UTC",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
