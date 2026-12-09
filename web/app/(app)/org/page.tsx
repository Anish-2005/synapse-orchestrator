import Link from "next/link";

import { OrgAdminPanel } from "@/components/OrgAdminPanel";
import { PageHeading } from "@/components/PageHeading";
import { ApiError, fetchApiKeys, fetchInvites, fetchOrg } from "@/lib/server";
import { asUtcTimestamp } from "@/lib/date";
import type { ApiKeyOut, InviteOut, OrgOut } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { IconUsers } from "@/components/icons";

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
        <PageHeading title="Workspace settings" />
        <section className="card org-access-denied" aria-labelledby="settings-access-title">
          <h2 id="settings-access-title">Administrator access required</h2>
          <p>Workspace settings are available to administrators.</p>
          <Link href="/runs" className="link">Back to runs</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page settings-page">
      <PageHeading title="Workspace settings" />

      <div className="settings-layout">
        <nav className="settings-index" aria-label="Settings sections">
          <a href="#general-settings">General</a>
          <a href="#team-invites">Team invites</a>
          <a href="#api-keys">API keys</a>
          <a href="#workspace-members">Members</a>
        </nav>
        <div className="settings-body">
          <OrgAdminPanel org={org} invites={invites} keys={keys} />
          <section className="org-card" id="workspace-members" aria-labelledby="members-heading" tabIndex={-1}>
            <div className="org-section-head">
              <h2 id="members-heading">Members</h2>
              <span className="org-section-count">{org.members.length} {org.members.length === 1 ? "member" : "members"}</span>
            </div>
            {org.members.length === 0 ? (
              <EmptyState layout="inline" icon={<IconUsers />} title="No members yet"
                description="Team members appear here after they accept a workspace invite." />
            ) : (
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable workspace members">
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
                          <span className="member-avatar" aria-hidden="true">{initials(m.name || m.email || "?")}</span>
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
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
