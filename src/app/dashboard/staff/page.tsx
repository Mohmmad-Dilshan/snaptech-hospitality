import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { DEFAULT_ROLES, ROLE_PERMISSION_MAP } from "@/lib/permissions/rbac";

export default function StaffPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Staff & Roles"
      subtitle="Role-based permissions protecting your revenue, menus, and operations."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/staff"
    >
      <div className="glass-panel rounded-3xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Default Role Permissions</h2>
          <p className="mt-1 text-sm text-muted">
            Each staff member only receives access to the screens required for their role.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/70 text-xs uppercase text-muted">
              <tr>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Access Scope</th>
                <th className="py-2.5">Key Highlights</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {DEFAULT_ROLES.map((role) => {
                const perms = ROLE_PERMISSION_MAP[role];
                return (
                  <tr key={role}>
                    <td className="py-3 pr-4 font-semibold capitalize text-foreground">{role}</td>
                    <td className="py-3 pr-4 text-muted">{perms.length} permissions</td>
                    <td className="py-3 text-xs text-muted">
                      {perms.length === 0
                        ? "Custom permissions configured per team member"
                        : perms.slice(0, 4).join(", ").replaceAll("_", " ") + (perms.length > 4 ? "…" : "")}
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
