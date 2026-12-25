import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const BUSINESS_DASHBOARD_NAV: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/dashboard" },
  { label: "Digital Menu", href: "/dashboard/menu", badge: "P2" },
  { label: "QR Codes", href: "/dashboard/qr", badge: "P2" },
  { label: "Tables & Floors", href: "/dashboard/tables", badge: "P2" },
  { label: "Orders", href: "/dashboard/orders", badge: "P3" },
  { label: "Kitchen (KDS)", href: "/dashboard/kitchen", badge: "P3" },
  { label: "Billing & Payments", href: "/dashboard/billing", badge: "P3" },
  { label: "Staff & RBAC", href: "/dashboard/staff", badge: "P4" },
  { label: "Inventory", href: "/dashboard/inventory", badge: "P4" },
  { label: "CRM", href: "/dashboard/crm", badge: "P4" },
  { label: "Analytics", href: "/dashboard/analytics", badge: "P4" },
  { label: "Subscription", href: "/dashboard/subscription", badge: "P4" },
  { label: "Hotel & Rooms", href: "/dashboard/hotel", badge: "P6" },
];
