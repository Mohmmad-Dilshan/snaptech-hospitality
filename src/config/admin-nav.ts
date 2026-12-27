import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const SUPER_ADMIN_NAV: readonly SidebarNavItem[] = [
  { label: "Platform Overview", href: "/admin", group: "Control Tower", icon: "overview" },
  { label: "Organizations", href: "/admin/organizations", group: "Control Tower", icon: "organizations" },
  { label: "Users", href: "/admin/users", group: "Control Tower", icon: "staff" },
  { label: "Plans & Pricing", href: "/admin/plans", group: "Control Tower", icon: "billing" },
  { label: "Feature Controls", href: "/admin/features", group: "Control Tower", icon: "controls" },
  { label: "Audit Logs", href: "/admin/audit-logs", group: "Security", icon: "audit" },
  { label: "Admins & 2FA", href: "/admin/security", group: "Security", icon: "security" },
];
