import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

export const BUSINESS_DASHBOARD_NAV: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/dashboard", group: "Operations", icon: "home" },
  { label: "Live Orders", href: "/dashboard/orders", group: "Operations", icon: "orders" },
  { label: "Kitchen Display", href: "/dashboard/kitchen", group: "Operations", icon: "kitchen" },
  { label: "Tables", href: "/dashboard/tables", group: "Operations", icon: "tables" },
  { label: "Menu Builder", href: "/dashboard/menu", group: "Catalog", icon: "menu" },
  { label: "QR Codes", href: "/dashboard/qr", group: "Catalog", icon: "qr" },
  { label: "Billing & GST", href: "/dashboard/billing", group: "Business", icon: "billing" },
  { label: "Reports", href: "/dashboard/analytics", group: "Business", icon: "analytics" },
  { label: "Inventory", href: "/dashboard/inventory", group: "Business", icon: "inventory" },
  { label: "Customers", href: "/dashboard/crm", group: "Business", icon: "crm" },
  { label: "Staff & Roles", href: "/dashboard/staff", group: "Business", icon: "staff" },
  { label: "Hotel Rooms", href: "/dashboard/hotel", group: "Business", icon: "hotel" },
  { label: "Feature Guide", href: "/dashboard/guide", group: "Help", icon: "guide" },
];
