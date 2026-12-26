import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const BUSINESS_DASHBOARD_NAV: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/dashboard", group: "Workspace", icon: "home" },
  { label: "Orders", href: "/dashboard/orders", group: "Operations", icon: "orders" },
  { label: "Kitchen Display", href: "/dashboard/kitchen", group: "Operations", icon: "kitchen" },
  { label: "Tables", href: "/dashboard/tables", group: "Operations", icon: "tables" },
  { label: "Menu Builder", href: "/dashboard/menu", group: "Catalog", icon: "menu" },
  { label: "QR Codes", href: "/dashboard/qr", group: "Catalog", icon: "qr" },
  { label: "Billing & GST", href: "/dashboard/billing", group: "Management", icon: "billing" },
  { label: "Reports", href: "/dashboard/analytics", group: "Management", icon: "analytics" },
  { label: "Staff & Roles", href: "/dashboard/staff", group: "Management", icon: "staff" },
  { label: "Inventory", href: "/dashboard/inventory", group: "Management", icon: "inventory" },
  { label: "Customers", href: "/dashboard/crm", group: "Management", icon: "crm" },
  { label: "Hotel Rooms", href: "/dashboard/hotel", group: "Hospitality", icon: "hotel" },
  { label: "Plan & Trial", href: "/dashboard/subscription", group: "Settings", icon: "subscription" },
];
