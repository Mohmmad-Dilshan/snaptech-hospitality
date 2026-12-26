"use client";

import { useState } from "react";
import { ChefHat, CreditCard, LayoutDashboard, QrCode, UtensilsCrossed } from "lucide-react";

const TABS = [
  {
    key: "qr",
    label: "QR Menu",
    icon: QrCode,
    heading: "Instant browser menu — no app download.",
    description:
      "Each table or room gets a unique encrypted QR link. Update prices or mark items unavailable and every phone sees it immediately.",
    highlights: ["Opaque token security", "PNG & SVG print exports", "Veg / Non-Veg badges"],
    mockRows: [
      { left: "Table T-01 · Main Floor", right: "Active QR", tone: "text-success bg-success/10" },
      { left: "Table T-04 · Window", right: "Active QR", tone: "text-success bg-success/10" },
      { left: "Room 204 · Deluxe", right: "Guest Portal", tone: "text-primary bg-primary/10" },
    ],
  },
  {
    key: "menu",
    label: "Menu Builder",
    icon: UtensilsCrossed,
    heading: "Add dishes and control availability in one tap.",
    description:
      "Organize categories, GST tax rates, and dietary tags. Unavailable items are blocked automatically on the customer menu.",
    highlights: ["Category grouping", "GST basis-point math", "One-tap availability toggle"],
    mockRows: [
      { left: "Cappuccino · Beverages", right: "Available", tone: "text-success bg-success/10" },
      { left: "Margherita Pizza · Mains", right: "Available", tone: "text-success bg-success/10" },
      { left: "Seasonal Berry Tart · Desserts", right: "Unavailable", tone: "text-danger bg-danger/10" },
    ],
  },
  {
    key: "kitchen",
    label: "Kitchen (KDS)",
    icon: ChefHat,
    heading: "Clear ticket workflow with zero financial exposure.",
    description:
      "Kitchen staff see only items, modifiers, and notes across New → Accepted → Preparing → Ready lanes — never billing or subscription data.",
    highlights: ["Least-privilege access", "Tablet-ready layout", "4-stage ticket flow"],
    mockRows: [
      { left: "Lane 01 · New Order", right: "Awaiting accept", tone: "text-primary bg-primary/10" },
      { left: "Lane 02 · Preparing", right: "In kitchen", tone: "text-warning bg-warning/10" },
      { left: "Lane 03 · Ready", right: "Notify waiter", tone: "text-success bg-success/10" },
    ],
  },
  {
    key: "billing",
    label: "GST Billing",
    icon: CreditCard,
    heading: "Exact integer-paise bills and even split checks.",
    description:
      "Discounts, service charges, GST percentages, and multi-guest bill splits are calculated in integer paise so totals never suffer rounding errors.",
    highlights: ["Zero floating-point drift", "Exact remainder split", "Audit-ready invoices"],
    mockRows: [
      { left: "Subtotal & discount clamp", right: "Exact paise", tone: "text-foreground bg-black/5" },
      { left: "Configurable GST rate", right: "5% / 12% / 18%", tone: "text-primary bg-primary/10" },
      { left: "Split bill across guests", right: "Balanced sum", tone: "text-success bg-success/10" },
    ],
  },
] as const;

export function InteractiveProductPreview() {
  const [activeKey, setActiveKey] = useState<(typeof TABS)[number]["key"]>("qr");
  const active = TABS.find((t) => t.key === activeKey) ?? TABS[0];

  return (
    <div className="glass-panel mx-auto mt-12 max-w-5xl overflow-hidden rounded-3xl">
      {/* Window chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-white/70 px-5 py-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
          <span className="ml-2 text-[11px] font-medium text-muted">
            SnapTech Workspace Preview
          </span>
        </div>

        <div className="flex flex-wrap gap-1 rounded-full bg-black/[0.04] p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveKey(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  isActive
                    ? "bg-white text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview body */}
      <div className="grid gap-8 p-6 text-left sm:p-8 md:grid-cols-5">
        <div className="flex flex-col justify-center md:col-span-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LayoutDashboard className="h-4 w-4" />
          </div>
          <h3 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
            {active.heading}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{active.description}</p>
          <ul className="mt-5 space-y-2 text-xs font-medium text-foreground/85">
            {active.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border/70 bg-white/85 p-5 shadow-xs md:col-span-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold text-foreground">{active.label} Workflow</span>
            <span className="rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-muted">
              Illustrative preview
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {active.mockRows.map((row) => (
              <div
                key={row.left}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-background/70 px-4 py-3 text-sm"
              >
                <span className="font-medium text-foreground">{row.left}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.tone}`}>
                  {row.right}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
