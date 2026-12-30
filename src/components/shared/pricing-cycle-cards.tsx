"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/money";
import type { BillingCycle, PlanEntitlements } from "@/modules/subscriptions/entitlements";
import {
  BILLING_CYCLES,
  computeCyclePricing,
} from "@/modules/subscriptions/plan-utils";

function formatMoneyShort(paise: number): string {
  return formatINR(paise).replace(".00", "");
}

const PLAN_AUDIENCE: Record<string, string> = {
  free: "Try the full platform free",
  starter: "For cafes, bakeries & QSR",
  professional: "For busy restaurants & kitchens",
  business_hotel: "For hotels, resorts & chains",
};

const ALL_INCLUSIVE_PERKS: readonly string[] = [
  "All features unlocked (no locks)",
  "QR Menu, Combos & Offer badges",
  "Live Orders, KDS & KOT print",
  "Staff, Billing, Inventory & CRM",
  "Business App (PC & Mobile PWA)",
  "No per-staff or per-QR restriction",
];

export function PricingCycleCards({
  plans,
  mode,
  currentPlanCode,
  canRequest = false,
  upgradesEnabled = false,
  pending = false,
  pendingCode = null,
  onRequestPlan,
  defaultCycle = "3m",
}: Readonly<{
  plans: readonly PlanEntitlements[];
  mode: "marketing" | "dashboard";
  currentPlanCode?: string;
  canRequest?: boolean;
  upgradesEnabled?: boolean;
  pending?: boolean;
  pendingCode?: string | null;
  onRequestPlan?: (planCode: string, cycle: BillingCycle) => void;
  defaultCycle?: BillingCycle;
}>) {
  const [cycle, setCycle] = useState<BillingCycle>(defaultCycle);
  const activeMeta = BILLING_CYCLES.find((c) => c.key === cycle) ?? BILLING_CYCLES[0];

  const maxDiscountByCycle = new Map<BillingCycle, number>();
  for (const c of BILLING_CYCLES) {
    let best = 0;
    for (const p of plans) {
      if (p.monthlyPriceMinorUnits <= 0) continue;
      const d = computeCyclePricing(p, c.key).discountPercent;
      if (d > best) best = d;
    }
    maxDiscountByCycle.set(c.key, best);
  }

  return (
    <div className="space-y-6">
      {/* Billing Cycle Switcher */}
      <div className="flex flex-col items-center gap-2">
        <div
          role="tablist"
          aria-label="Billing cycle"
          className="inline-flex flex-wrap justify-center gap-1 rounded-2xl border border-border bg-surface p-1 shadow-xs"
        >
          {BILLING_CYCLES.map((item) => {
            const active = cycle === item.key;
            const maxOff = maxDiscountByCycle.get(item.key) ?? 0;
            const pillClass = active
              ? "bg-primary text-white shadow-xs"
              : "text-muted hover:text-foreground";
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCycle(item.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${pillClass}`}
              >
                <span>{item.label}</span>
                {maxOff > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-success/10 text-success"
                    }`}
                  >
                    Up to {maxOff}% OFF
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="inline-flex items-center gap-1.5 text-center text-xs font-medium text-muted">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            <strong className="text-foreground">All features unlocked for everyone.</strong>{" "}
            Start with a 30-day free trial — then save big on {activeMeta.label.toLowerCase()} plans.
          </span>
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const featured = plan.code === "professional";
          const isCurrent = mode === "dashboard" && plan.code === currentPlanCode;
          const busy = pending && pendingCode === plan.code;
          const pricing = computeCyclePricing(plan, cycle);
          const isFree = plan.monthlyPriceMinorUnits <= 0;
          const audience = PLAN_AUDIENCE[plan.code] ?? "Full hospitality platform";

          const cardClass = featured
            ? "border-primary bg-admin-bg text-white shadow-xl"
            : "border-border bg-surface text-foreground";
          const mutedClass = featured ? "text-white/70" : "text-muted";
          const checkClass = featured ? "text-sky-400" : "text-primary";

          return (
            <div
              key={plan.code}
              className={`flex flex-col justify-between gap-5 rounded-2xl border p-6 ${cardClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{plan.name}</h3>
                  {featured && (
                    <span className="rounded-full bg-[#0071e3]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                      Popular
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-xs ${mutedClass}`}>{audience}</p>

                <div className="mt-4">
                  {isFree ? (
                    <p className="flex items-baseline gap-1 text-3xl font-extrabold tracking-tight tabular-nums">
                      <span>₹0</span>
                      <span className={`text-xs font-medium ${mutedClass}`}>
                        /{plan.trialDays || 30} days
                      </span>
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <p className="text-3xl font-extrabold tracking-tight tabular-nums">
                          {formatMoneyShort(pricing.totalMinorUnits)}
                        </p>
                        {pricing.hasDiscount && (
                          <span className={`text-sm font-medium line-through tabular-nums ${mutedClass}`}>
                            {formatMoneyShort(pricing.regularMinorUnits)}
                          </span>
                        )}
                      </div>
                      <p className={`mt-0.5 text-xs font-medium ${mutedClass}`}>
                        for {activeMeta.label.toLowerCase()}
                        {activeMeta.months > 1 && (
                          <span>
                            {" "}
                            ·{" "}
                            <strong className={featured ? "text-white" : "text-foreground"}>
                              {formatMoneyShort(pricing.effectiveMonthlyMinorUnits)}/mo
                            </strong>
                          </span>
                        )}
                      </p>
                      {pricing.hasDiscount && (
                        <span className="mt-2 inline-flex items-center rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-extrabold text-success">
                          Save {formatMoneyShort(pricing.savingsMinorUnits)} ({pricing.discountPercent}% OFF)
                        </span>
                      )}
                    </>
                  )}
                </div>

                <p className={`mt-2.5 text-[11px] font-semibold ${featured ? "text-sky-300" : "text-primary"}`}>
                  {isCurrent
                    ? "Active on your venue"
                    : `First ${plan.trialDays || 30} days free · Full access`}
                </p>

                <ul className={`mt-5 space-y-2 text-xs ${featured ? "text-white/85" : "text-muted"}`}>
                  {ALL_INCLUSIVE_PERKS.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${checkClass}`} />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {mode === "marketing" && (
                <Link
                  href="/register"
                  className={`block rounded-xl py-2.5 text-center text-xs font-semibold transition-colors ${
                    featured
                      ? "bg-white text-foreground hover:bg-white/90"
                      : "bg-primary text-white hover:bg-primary-dark"
                  }`}
                >
                  Start {plan.trialDays || 30}-day free trial
                </Link>
              )}

              {mode === "dashboard" && upgradesEnabled && canRequest && !isCurrent && onRequestPlan && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => onRequestPlan(plan.code, cycle)}
                  className={`h-9 w-full rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                    featured
                      ? "bg-[#0071e3] text-white hover:bg-[#005bb5]"
                      : "bg-primary text-white hover:bg-primary/90"
                  }`}
                >
                  {busy ? "Sending..." : `Request ${plan.name} (${activeMeta.shortLabel})`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
