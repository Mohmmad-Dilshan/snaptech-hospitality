import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const BUSINESS_DASHBOARD_NAV: readonly SidebarNavItem[] = [
  { label: "Home", href: "/dashboard", group: "Overview" },
  { label: "Orders", href: "/dashboard/orders", group: "Operations" },
  { label: "Kitchen Display", href: "/dashboard/kitchen", group: "Operations" },
  { label: "Tables", href: "/dashboard/tables", group: "Operations" },
  { label: "Menu", href: "/dashboard/menu", group: "Catalog" },
  { label: "QR Codes", href: "/dashboard/qr", group: "Catalog" },
  { label: "Billing", href: "/dashboard/billing", group: "Business" },
  { label: "Staff", href: "/dashboard/staff", group: "Business" },
  { label: "Inventory", href: "/dashboard/inventory", group: "Business" },
  { label: "Customers", href: "/dashboard/crm", group: "Business" },
  { label: "Reports", href: "/dashboard/analytics", group: "Business" },
  { label: "Hotel Rooms", href: "/dashboard/hotel", group: "Hospitality" },
  { label: "Plan & Trial", href: "/dashboard/subscription", group: "Settings" },
];
