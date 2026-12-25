import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { DEFAULT_ROLES, ROLE_PERMISSION_MAP } from "@/lib/permissions/rbac";

export default function StaffPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Staff & RBAC Permissions"
      subtitle="Least-privilege role matrix enforced server-side and in PostgreSQL RLS."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/staff"
    >
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Default Role Matrix</h2>
          <p className="mt-1 text-sm text-muted">
            Permission counts derive directly from <code>src/lib/permissions/rbac.ts</code>.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/70 text-xs uppercase text-muted">
              <tr>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Granted Permissions</th>
                <th className="py-2.5">Key Highlights</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {DEFAULT_ROLES.map((role) => {
                const perms = ROLE_PERMISSION_MAP[role];
                return (
                  <tr key={role}>
                    <td className="py-3 pr-4 font-semibold capitalize text-foreground">{role}</td>
                    <td className="py-3 pr-4 text-muted">{perms.length}</td>
                    <td className="py-3 text-xs text-muted">
                      {perms.length === 0
                        ? "Configurable custom permissions"
                        : perms.slice(0, 5).join(", ") + (perms.length > 5 ? "…" : "")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
