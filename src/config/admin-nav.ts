import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const SUPER_ADMIN_NAV: readonly SidebarNavItem[] = [
  { label: "Platform Overview", href: "/admin", group: "Control Tower", icon: "overview" },
  { label: "Organizations", href: "/admin/organizations", group: "Control Tower", icon: "organizations" },
  { label: "Feature Controls", href: "/admin/features", group: "Control Tower", icon: "controls" },
  { label: "Audit Logs", href: "/admin/audit-logs", group: "Security", icon: "audit" },
  { label: "2FA & Security", href: "/admin/security", group: "Security", icon: "security" },
];
