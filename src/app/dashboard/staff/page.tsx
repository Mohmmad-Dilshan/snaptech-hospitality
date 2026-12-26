import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { DEFAULT_ROLES, ROLE_PERMISSION_MAP } from "@/lib/permissions/rbac";

export default function StaffPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Staff & Roles"
      subtitle="Least-privilege RBAC permissions protecting your revenue, menus, and operations."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/staff"
    >
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">Role Permission Matrix</h2>
            <p className="mt-0.5 text-xs text-muted">
              Each staff member only receives access to the screens required for their role.
            </p>
          </div>
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            Server-Enforced RBAC
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Scope</th>
                <th className="py-2.5">Key Highlights</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {DEFAULT_ROLES.map((role) => {
                const perms = ROLE_PERMISSION_MAP[role];
                return (
                  <tr key={role} className="hover:bg-background/60 transition-colors">
                    <td className="py-3.5 pr-4 font-bold capitalize text-foreground">{role}</td>
                    <td className="py-3.5 pr-4">
                      <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                        {perms.length} perms
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-muted">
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
