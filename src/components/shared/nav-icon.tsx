"use client";

import {
  BarChart3,
  BedDouble,
  BookOpen,
  Boxes,
  Building2,
  ChefHat,
  ClipboardList,
  CreditCard,
  Grid2x2,
  HeartHandshake,
  Home,
  LayoutDashboard,
  QrCode,
  ReceiptText,
  ScrollText,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export type NavIconKey =
  | "home"
  | "orders"
  | "kitchen"
  | "tables"
  | "menu"
  | "qr"
  | "billing"
  | "staff"
  | "inventory"
  | "crm"
  | "analytics"
  | "hotel"
  | "subscription"
  | "guide"
  | "overview"
  | "organizations"
  | "controls"
  | "settings"
  | "audit"
  | "security";

const ICON_MAP: Record<NavIconKey, LucideIcon> = {
  home: Home,
  orders: ClipboardList,
  kitchen: ChefHat,
  tables: Grid2x2,
  menu: UtensilsCrossed,
  qr: QrCode,
  billing: ReceiptText,
  staff: Users,
  inventory: Boxes,
  crm: HeartHandshake,
  analytics: BarChart3,
  hotel: BedDouble,
  subscription: CreditCard,
  guide: BookOpen,
  overview: LayoutDashboard,
  organizations: Building2,
  controls: SlidersHorizontal,
  settings: Settings2,
  audit: ScrollText,
  security: ShieldCheck,
};

export function NavIcon({
  name,
  className = "h-4 w-4 shrink-0",
}: {
  name?: NavIconKey;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Sparkles;
  return <Icon className={className} />;
}
