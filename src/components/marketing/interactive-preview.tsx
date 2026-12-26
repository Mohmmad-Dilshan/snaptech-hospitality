"use client";

import { useState } from "react";
import {
  ChefHat,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

const TABS = [
  {
    key: "business",
    label: "Business OS",
    icon: LayoutDashboard,
    chrome: "app.snaptechdigital.com/dashboard",
    accent: "bg-primary text-white",
    heading: "Run tables, menus, and live orders from one crisp workspace.",
    description:
      "Add dishes with photos and GST rates, print table QRs, update occupancy states, and track net sales in real time.",
    highlights: [
      "Guided setup checklist",
      "One-tap availability & Cash/UPI payment mark",
      "Strict per-organization workspace isolation",
    ],
    sidebar: ["Overview", "Orders", "Kitchen Display", "Tables", "Menu Builder", "QR Codes"],
    rows: [
      { left: "ORD-1042 · Table T-01", meta: "2 items · ₹420.00", badge: "Preparing", tone: "bg-amber-50 text-amber-800 border-amber-200" },
      { left: "ORD-1041 · Table T-04", meta: "4 items · ₹1,180.00", badge: "Paid (UPI)", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
      { left: "ORD-1040 · Room 204", meta: "1 item · ₹290.00", badge: "Ready", tone: "bg-primary-soft text-primary border-primary/20" },
    ],
  },
  {
    key: "customer",
    label: "Customer QR",
    icon: Smartphone,
    chrome: "menu.snaptechdigital.com/customer",
    accent: "bg-primary text-white",
    heading: "Fast mobile ordering — no app install, no account wall.",
    description:
      "Guests scan the table or room QR, filter by category or veg/non-veg, tap + to build a cart, and send orders straight to the kitchen.",
    highlights: [
      "Indian veg / non-veg FSSAI dietary indicators",
      "Sticky mobile cart bar & kitchen notes",
      "Instant order receipt with idempotent submit",
    ],
    sidebar: ["Table T-01", "All Items", "Beverages", "Starters", "Mains", "Cart (2)"],
    rows: [
      { left: "Cappuccino · Beverages", meta: "Veg · ₹180.00", badge: "− 1 +", tone: "bg-primary text-white border-primary" },
      { left: "Paneer Tikka Roll", meta: "Veg · ₹240.00", badge: "− 1 +", tone: "bg-primary text-white border-primary" },
      { left: "Cold Brew Tonic", meta: "Vegan · ₹210.00", badge: "+ Add", tone: "bg-surface text-primary border-primary/30" },
    ],
  },
  {
    key: "kitchen",
    label: "Kitchen (KDS)",
    icon: ChefHat,
    chrome: "app.snaptechdigital.com/dashboard/kitchen",
    accent: "bg-foreground text-white",
    heading: "High-contrast ticket lanes with zero financial exposure.",
    description:
      "Kitchen teams move orders through New → Accepted → Preparing → Ready right from a tablet — never seeing revenue, GST, or subscription settings.",
    highlights: [
      "Least-privilege database query (no prices)",
      "One-tap ticket progression buttons",
      "Auto-refreshing live queue",
    ],
    sidebar: ["New Order", "Accepted", "Preparing", "Ready"],
    rows: [
      { left: "ORD-1042 · 2× Cappuccino", meta: "Note: less sugar · 2m ago", badge: "Start Prep", tone: "bg-amber-50 text-amber-800 border-amber-200" },
      { left: "ORD-1041 · 1× Margherita", meta: "Note: crispy crust · 6m ago", badge: "Mark Ready", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
      { left: "ORD-1039 · 2× Masala Chai", meta: "Ready for pickup · 9m ago", badge: "Handed Off", tone: "bg-surface-subtle text-muted border-border" },
    ],
  },
  {
    key: "admin",
    label: "Master Admin",
    icon: ShieldCheck,
    chrome: "admin.snaptechdigital.com/admin",
    accent: "bg-admin-bg text-amber-300",
    heading: "A dedicated obsidian control tower for platform owners.",
    description:
      "Distinct dark console for SnapTech Digital internal admins to oversee registered businesses, suspend/reactivate workspaces, inspect audit logs, and enforce TOTP 2FA.",
    highlights: [
      "Database-enforced platform admin role guard",
      "Mandatory AAL2 two-factor authentication",
      "Immutable audit trail for admin actions",
    ],
    sidebar: ["Overview", "Organizations", "Audit Logs", "2FA & Security"],
    rows: [
      { left: "Brew & Craft Cafe", meta: "Cafe · Active workspace", badge: "Active", tone: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
      { left: "Spice Route Bistro", meta: "Restaurant · Active workspace", badge: "Active", tone: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
      { left: "Harbor View Suites", meta: "Hotel · Awaiting review", badge: "Active", tone: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
    ],
  },
] as const;

export function InteractiveProductPreview() {
  const [activeKey, setActiveKey] = useState<(typeof TABS)[number]["key"]>("business");
  const active = TABS.find((t) => t.key === activeKey) ?? TABS[0];
  const isAdmin = active.key === "admin";

  return (
    <div className="mx-auto mt-12 max-w-5xl">
      {/* Mode switcher */}
      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveKey(tab.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                isSelected
                  ? tab.key === "admin"
                    ? "border-admin-bg bg-admin-bg text-amber-300 shadow-sm"
                    : "border-primary bg-primary text-white shadow-sm"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Browser mockup frame */}
      <div
        className={`mt-5 overflow-hidden rounded-2xl border shadow-[0_24px_60px_-28px_rgba(20,20,19,0.28)] transition-colors ${
          isAdmin ? "border-white/10 bg-admin-bg text-white" : "border-border bg-surface text-foreground"
        }`}
      >
        {/* Top chrome */}
        <div
          className={`flex items-center justify-between gap-4 border-b px-4 py-2.5 ${
            isAdmin ? "border-white/10 bg-[#0d0f11]" : "border-border bg-background"
          }`}
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className={`h-2.5 w-2.5 rounded-full ${isAdmin ? "bg-white/20" : "bg-[#d6d6cf]"}`} />
            <span className={`h-2.5 w-2.5 rounded-full ${isAdmin ? "bg-white/20" : "bg-[#d6d6cf]"}`} />
            <span className={`h-2.5 w-2.5 rounded-full ${isAdmin ? "bg-white/20" : "bg-[#d6d6cf]"}`} />
          </div>
          <span
            className={`truncate rounded-md px-3 py-0.5 font-mono text-[11px] ${
              isAdmin ? "bg-white/[0.06] text-white/60" : "bg-surface border border-border text-muted"
            }`}
          >
            {active.chrome}
          </span>
          <span
            className={`hidden text-[10px] font-semibold uppercase tracking-wider sm:inline-block ${
              isAdmin ? "text-amber-400" : "text-muted"
            }`}
          >
            Illustrative
          </span>
        </div>

        {/* Inside app layout */}
        <div className="grid md:grid-cols-12">
          {/* Mini sidebar */}
          <div
            className={`hidden flex-col gap-1 border-r p-3 md:col-span-3 md:flex ${
              isAdmin ? "border-white/10 bg-[#111315]" : "border-border bg-background/60"
            }`}
          >
            {active.sidebar.map((item, idx) => (
              <div
                key={item}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  idx === 1
                    ? isAdmin
                      ? "bg-amber-400/15 text-amber-300"
                      : "bg-primary-soft text-primary font-semibold"
                    : isAdmin
                      ? "text-white/55"
                      : "text-muted"
                }`}
              >
                {item}
              </div>
            ))}
          </div>

          {/* Main preview body */}
          <div className="p-6 text-left sm:p-7 md:col-span-9">
            <h3 className="text-lg font-bold tracking-tight sm:text-xl">{active.heading}</h3>
            <p className={`mt-1.5 text-sm leading-relaxed ${isAdmin ? "text-white/65" : "text-muted"}`}>
              {active.description}
            </p>

            <div className="mt-5 space-y-2.5">
              {active.rows.map((row) => (
                <div
                  key={row.left}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    isAdmin
                      ? "border-white/10 bg-white/[0.04]"
                      : "border-border bg-background/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{row.left}</div>
                    <div className={`text-xs ${isAdmin ? "text-white/50" : "text-muted"}`}>
                      {row.meta}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${row.tone}`}
                  >
                    {row.badge}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {active.highlights.map((h) => (
                <span
                  key={h}
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    isAdmin ? "text-white/75" : "text-foreground/80"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isAdmin ? "bg-amber-400" : "bg-primary"}`} />
                  {h}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
