"use client";

import { useState } from "react";
import { ChefHat, LayoutDashboard, Smartphone } from "lucide-react";

const TABS = [
  {
    key: "business",
    label: "Business OS",
    icon: LayoutDashboard,
    chrome: "Business Dashboard · Live Orders",
    heading: "Run tables, menus, combos, and live orders from one crisp workspace.",
    description:
      "Add dishes with photos and GST rates, build combo offers, print QR codes, update occupancy states, and track sales in real time.",
    highlights: [
      "Guided setup + installable PC & Mobile PWA",
      "Combo offers, cut-price & % OFF badges",
      "Strict per-business workspace isolation",
    ],
    sidebar: ["Overview", "Live Orders", "Kitchen KDS", "Menu & Combos", "QR Studio", "Billing"],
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
    chrome: "Guest QR Menu · No App Required",
    heading: "Fast mobile ordering — no app install, no account wall.",
    description:
      "Guests scan the table or room QR, browse categories and combos, add items, place multiple rounds, and track every order live.",
    highlights: [
      "Indian veg / non-veg FSSAI dietary indicators",
      "Multi-order live tracker & combined bill",
      "English + Hindi instant menu switch",
    ],
    sidebar: ["Table T-01", "Combos", "Beverages", "Starters", "Mains", "Track (2)"],
    rows: [
      { left: "Cafe Duo Combo", meta: "Veg · ₹399 (Save ₹128)", badge: "24% OFF", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
      { left: "Paneer Tikka Roll", meta: "Veg · ₹240.00", badge: "− 1 +", tone: "bg-primary text-white border-primary" },
      { left: "Cold Brew Tonic", meta: "Vegan · ₹210.00", badge: "+ Add", tone: "bg-surface text-primary border-primary/30" },
    ],
  },
  {
    key: "kitchen",
    label: "Kitchen (KDS)",
    icon: ChefHat,
    chrome: "Kitchen Display · Sound Alerts",
    heading: "High-contrast ticket lanes with zero pricing clutter.",
    description:
      "Kitchen teams hear instant order alerts and move tickets through New → Accepted → Preparing → Ready right from any phone or tablet.",
    highlights: [
      "Least-privilege kitchen view (no revenue)",
      "One-tap ticket progression & KOT print",
      "Auto-refreshing live order queue",
    ],
    sidebar: ["New Order", "Accepted", "Preparing", "Ready"],
    rows: [
      { left: "ORD-1042 · 2× Cappuccino", meta: "Note: less sugar · 2m ago", badge: "Start Prep", tone: "bg-amber-50 text-amber-800 border-amber-200" },
      { left: "ORD-1041 · 1× Margherita", meta: "Note: crispy crust · 6m ago", badge: "Mark Ready", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
      { left: "ORD-1039 · 2× Masala Chai", meta: "Ready for pickup · 9m ago", badge: "Handed Off", tone: "bg-surface-subtle text-muted border-border" },
    ],
  },
] as const;

export function InteractiveProductPreview() {
  const [activeKey, setActiveKey] = useState<(typeof TABS)[number]["key"]>("business");
  const active = TABS.find((t) => t.key === activeKey) ?? TABS[0];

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
                  ? "border-primary bg-primary text-white shadow-sm"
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
      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[0_24px_60px_-28px_rgba(20,20,19,0.28)]">
        {/* Top chrome */}
        <div className="flex items-center justify-between gap-4 border-b border-border bg-background px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6d6cf]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6d6cf]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6d6cf]" />
          </div>
          <span className="truncate rounded-md border border-border bg-surface px-3 py-0.5 font-mono text-[11px] text-muted">
            {active.chrome}
          </span>
          <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-muted sm:inline-block">
            Live Preview
          </span>
        </div>

        {/* Inside app layout */}
        <div className="grid md:grid-cols-12">
          {/* Mini sidebar */}
          <div className="hidden flex-col gap-1 border-r border-border bg-background/60 p-3 md:col-span-3 md:flex">
            {active.sidebar.map((item, idx) => (
              <div
                key={item}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  idx === 1
                    ? "bg-primary-soft text-primary font-semibold"
                    : "text-muted"
                }`}
              >
                {item}
              </div>
            ))}
          </div>

          {/* Main preview pane */}
          <div className="p-5 text-left sm:p-6 md:col-span-9">
            <h3 className="text-lg font-bold tracking-tight sm:text-xl">
              {active.heading}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {active.description}
            </p>

            <div className="mt-5 space-y-2.5">
              {active.rows.map((row) => (
                <div
                  key={row.left}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold">{row.left}</div>
                    <div className="text-xs text-muted">{row.meta}</div>
                  </div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${row.tone}`}
                  >
                    {row.badge}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {active.highlights.map((h) => (
                <div
                  key={h}
                  className="flex items-center gap-2 text-xs font-medium text-foreground/80"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {h}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
