"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";

const BUSINESS_FORMATS = [
  {
    key: "cafe",
    label: "Cafes & QSR",
    headline: "Turn tables faster with zero extra front-desk chaos.",
    summary: "Built for fast-moving coffee shops, bakeries, and quick-service counters.",
    points: [
      "Print table QRs once — update prices and sold-out drinks anytime.",
      "Zero app install for customers; opens cleanly in any mobile browser.",
      "Accurate integer-paise GST billing with Cash/UPI payment tracking.",
    ],
  },
  {
    key: "restaurant",
    label: "Restaurants",
    headline: "Keep dining floor, kitchen, and cashier perfectly in sync.",
    summary: "Structured workflows for multi-section dine-in operations.",
    points: [
      "Live table status tracking (Available, Occupied, Reserved, Cleaning).",
      "Dedicated Kitchen Display (KDS) separated from sensitive revenue data.",
      "Role-based permissions for owners, managers, cashiers, waiters, and kitchen staff.",
    ],
  },
  {
    key: "hotel",
    label: "Hotels & Resorts",
    headline: "Modern room QR dining & guest requests without legacy bloat.",
    summary: "Run F&B and room service portals from one shared platform.",
    points: [
      "Unique room QR portals for food orders, towels, water, laundry, and maintenance.",
      "Clear guest request workflow from Submitted to Completed.",
      "Housekeeping coordination built on the same tenant-isolated backend.",
    ],
  },
] as const;

export function FormatSelector() {
  const [selected, setSelected] = useState<(typeof BUSINESS_FORMATS)[number]["key"]>("cafe");
  const current = BUSINESS_FORMATS.find((f) => f.key === selected) ?? BUSINESS_FORMATS[0];

  return (
    <div className="surface-panel rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {BUSINESS_FORMATS.map((format) => {
          const active = format.key === selected;
          return (
            <button
              key={format.key}
              type="button"
              onClick={() => setSelected(format.key)}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-all ${
                active
                  ? "bg-foreground text-white shadow-xs"
                  : "border border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              {format.label}
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-8 grid max-w-4xl items-center gap-6 md:grid-cols-12">
        <div className="md:col-span-5 text-left">
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {current.headline}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{current.summary}</p>
        </div>

        <ul className="space-y-2.5 md:col-span-7">
          {current.points.map((pt) => (
            <li
              key={pt}
              className="flex items-start gap-3 rounded-xl border border-border bg-background/70 px-4 py-3 text-sm text-foreground"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Check className="h-3 w-3" />
              </span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: "Do my customers need to download an app or create an account?",
    a: "No. Customers simply scan the QR code on their table or hotel room using their phone camera and view your menu instantly in the browser.",
  },
  {
    q: "How does the 1-month free trial work?",
    a: "Every new business gets 30 days completely free with all features unlocked. No credit card is required to start, and you only pick a plan when you decide to continue.",
  },
  {
    q: "Is my business data safe from other businesses?",
    a: "Yes. Every organization is strictly isolated using PostgreSQL Row Level Security (RLS), role-based access control, and opaque SHA-256 hashed QR tokens.",
  },
  {
    q: "Do I need expensive POS hardware to get started?",
    a: "No. SnapTech runs in standard web browsers on phones, tablets, and laptops. You can print table QR codes in PNG or SVG right from your dashboard.",
  },
] as const;

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-border surface-panel overflow-hidden rounded-2xl">
      {FAQS.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-foreground hover:bg-background/60 transition-colors"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                  isOpen ? "rotate-180 text-primary" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 text-sm leading-relaxed text-muted">{item.a}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
