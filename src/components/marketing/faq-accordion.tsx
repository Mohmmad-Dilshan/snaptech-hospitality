"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const BUSINESS_FORMATS = [
  {
    key: "cafe",
    label: "Cafes & QSR",
    headline: "Faster table turns without extra staff.",
    points: [
      "Print table QRs once — update prices and sold-out drinks anytime.",
      "Zero app install for customers; opens in under 2 seconds in any mobile browser.",
      "Accurate integer-paise GST billing with easy split checks.",
    ],
  },
  {
    key: "restaurant",
    label: "Restaurants",
    headline: "Keep dining floor, kitchen, and cashier in sync.",
    points: [
      "Visual table status tracking (Available, Occupied, Reserved, Cleaning).",
      "Dedicated Kitchen Display (KDS) separated from sensitive revenue reports.",
      "Role-based access for owners, managers, cashiers, waiters, and kitchen staff.",
    ],
  },
  {
    key: "hotel",
    label: "Hotels & Resorts",
    headline: "Simple QR guest services from one shared backend.",
    points: [
      "Unique room QR portals for food orders, towels, water, laundry, and maintenance.",
      "Clear guest request workflow from Submitted to Completed.",
      "Housekeeping task coordination without buying bloated legacy software.",
    ],
  },
] as const;

export function FormatSelector() {
  const [selected, setSelected] = useState<(typeof BUSINESS_FORMATS)[number]["key"]>("cafe");
  const current = BUSINESS_FORMATS.find((f) => f.key === selected) ?? BUSINESS_FORMATS[0];

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {BUSINESS_FORMATS.map((format) => {
          const active = format.key === selected;
          return (
            <button
              key={format.key}
              type="button"
              onClick={() => setSelected(format.key)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-foreground text-white shadow-sm"
                  : "bg-black/[0.04] text-muted hover:text-foreground"
              }`}
            >
              {format.label}
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-8 max-w-2xl text-center">
        <h3 className="text-2xl font-semibold tracking-tight text-foreground">
          {current.headline}
        </h3>
        <ul className="mt-6 space-y-3 text-left text-sm text-muted">
          {current.points.map((pt) => (
            <li
              key={pt}
              className="flex items-start gap-3 rounded-2xl border border-border/60 bg-white/75 px-4 py-3 text-foreground"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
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
    <div className="mx-auto max-w-3xl divide-y divide-border/70 glass-panel overflow-hidden rounded-3xl">
      {FAQS.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-sm font-semibold text-foreground hover:bg-white/60 transition-colors"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                  isOpen ? "rotate-180" : ""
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
