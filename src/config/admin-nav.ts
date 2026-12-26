import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const SUPER_ADMIN_NAV: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/admin", group: "Platform" },
  { label: "Organizations", href: "/admin/organizations", group: "Platform" },
  { label: "Audit Logs", href: "/admin/audit-logs", group: "Security" },
  { label: "2FA & Security", href: "/admin/security", group: "Security" },
];
