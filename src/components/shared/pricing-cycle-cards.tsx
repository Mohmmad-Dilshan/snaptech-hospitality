"use client";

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

const CYCLE_TAGLINES: Record<BillingCycle, string> = {
  "1m": "Flexible monthly billing",
  "3m": "Best starter offer for cafes",
  "6m": "Extra savings for growing outlets",
  "12m": "Lowest price all year round",
};

const ALL_INCLUDED_FEATURES: readonly string[] = [
  "QR Menu + Custom Banner & Socials",
  "Combo Offers & % OFF Cut-Prices",
  "Live Orders + 5-Sec Ring Alert",
  "Kitchen Display System (KDS)",
  "Branded Designer QR Standees",
  "Multi-Order & Combined Table Bills",
  "Instagram Bio Safe (View Only / Takeaway)",
  "Table PIN & Anti-Spam Protection",
  "Loyalty Rewards (Free Coffee) & CRM",
  "Staff Roles, Inventory & GST Reports",
  "Hotel Rooms & Guest Service Alerts",
  "Business App (Mobile & PC PWA)",
];

export function PricingCycleCards({
  plans,
  mode,
  canRequest = false,
  upgradesEnabled = false,
  pending = false,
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
  // Single all-features-included pricing model driven live by Master Admin's Starter plan row
  const basePlan =
    plans.find((p) => p.code === "starter" && p.monthlyPriceMinorUnits > 0) ??
    plans.find((p) => p.monthlyPriceMinorUnits > 0) ??
    plans[0];

  if (!basePlan) return null;

  const trialDays = basePlan.trialDays || 30;

  return (
    <div className="space-y-8">
      {/* Free Trial Banner */}
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-center text-xs font-semibold text-foreground sm:rounded-full sm:px-5">
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span>
            First <strong className="text-primary">{trialDays} Days FREE (₹0)</strong> · All
            features unlocked · Zero payment commission
          </span>
        </div>
      </div>

      {/* 4 Clear Billing Cycle Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BILLING_CYCLES.map((item) => {
          const pricing = computeCyclePricing(basePlan, item.key);
          const featured = item.key === defaultCycle;
          const cardClass = featured
            ? "border-primary bg-admin-bg text-white shadow-xl"
            : "border-border bg-surface text-foreground";
          const mutedClass = featured ? "text-white/70" : "text-muted";
          let badgeLabel: string | null = null;
          if (featured) {
            badgeLabel = "Most Popular";
          } else if (item.key === "12m") {
            badgeLabel = "Best Value";
          }

          return (
            <div
              key={item.key}
              className={`flex flex-col justify-between gap-5 rounded-2xl border p-6 ${cardClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{item.label}</h3>
                  {badgeLabel && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        featured
                          ? "bg-[#0071e3]/30 text-sky-300"
                          : "bg-success/10 text-success"
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-xs ${mutedClass}`}>
                  {CYCLE_TAGLINES[item.key]}
                </p>

                <div className="mt-5">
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

                  <p className={`mt-1 text-xs font-medium ${mutedClass}`}>
                    {item.months === 1
                      ? "per month"
                      : `for ${item.label.toLowerCase()} · `}
                    {item.months > 1 && (
                      <strong className={featured ? "text-white" : "text-foreground"}>
                        {formatMoneyShort(pricing.effectiveMonthlyMinorUnits)}/mo
                      </strong>
                    )}
                  </p>

                  {pricing.hasDiscount ? (
                    <span
                      className={`mt-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        featured
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-success/10 text-success"
                      }`}
                    >
                      Save {formatMoneyShort(pricing.savingsMinorUnits)} ({pricing.discountPercent}% OFF)
                    </span>
                  ) : (
                    <span
                      className={`mt-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        featured ? "bg-white/10 text-white/80" : "bg-surface-subtle text-muted"
                      }`}
                    >
                      No long commitment
                    </span>
                  )}
                </div>

                <p className={`mt-4 border-t pt-3 text-[11px] font-semibold ${featured ? "border-white/15 text-sky-300" : "border-border/80 text-primary"}`}>
                  All features included · Unlimited team
                </p>
              </div>

              {mode === "marketing" && (
                <Link
                  href="/register"
                  className={`block rounded-xl py-2.5 text-center text-xs font-bold transition-colors ${
                    featured
                      ? "bg-white text-foreground hover:bg-white/90"
                      : "bg-primary text-white hover:bg-primary-dark"
                  }`}
                >
                  Start {trialDays}-Day Free Trial
                </Link>
              )}

              {mode === "dashboard" && upgradesEnabled && canRequest && onRequestPlan && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => onRequestPlan(basePlan.code, item.key)}
                  className={`h-10 w-full rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                    featured
                      ? "bg-[#0071e3] text-white hover:bg-[#005bb5]"
                      : "bg-primary text-white hover:bg-primary/90"
                  }`}
                >
                  {pending ? "Sending..." : `Choose ${item.label}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Single Clean All-Inclusive Checklist */}
      <div className="rounded-2xl border border-border bg-background/60 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-foreground">
            Everything included in every plan
          </h4>
          <span className="text-xs font-medium text-muted">
            Zero hidden locks · Cash/UPI or your own Razorpay
          </span>
        </div>
        <ul className="grid gap-2.5 text-xs text-foreground/90 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_INCLUDED_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
