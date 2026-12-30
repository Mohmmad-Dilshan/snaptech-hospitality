import {
  DEFAULT_PLAN_DEFINITIONS,
  type BillingCycle,
  type PlanEntitlements,
} from "./entitlements.ts";
import { VALID_PLAN_CODES } from "../features/constants.ts";

export interface ManagedPlanDefinition extends PlanEntitlements {
  isActive: boolean;
}

export const BILLING_CYCLES: readonly {
  key: BillingCycle;
  label: string;
  shortLabel: string;
  months: number;
  badge?: string;
}[] = [
  { key: "1m", label: "1 Month", shortLabel: "1M", months: 1 },
  { key: "3m", label: "3 Months", shortLabel: "3M", months: 3, badge: "Popular Offer" },
  { key: "6m", label: "6 Months", shortLabel: "6M", months: 6, badge: "Save More" },
  { key: "12m", label: "1 Year", shortLabel: "1Y", months: 12, badge: "Best Value" },
] as const;

export function isValidBillingCycle(value: string | null | undefined): value is BillingCycle {
  return value === "1m" || value === "3m" || value === "6m" || value === "12m";
}

export interface CyclePricingSummary {
  cycle: BillingCycle;
  months: number;
  totalMinorUnits: number;
  regularMinorUnits: number;
  effectiveMonthlyMinorUnits: number;
  savingsMinorUnits: number;
  discountPercent: number;
  hasDiscount: boolean;
}

export function computeCyclePricing(
  plan: Pick<
    PlanEntitlements,
    "monthlyPriceMinorUnits" | "price3mMinorUnits" | "price6mMinorUnits" | "price12mMinorUnits"
  >,
  cycle: BillingCycle,
): CyclePricingSummary {
  const meta = BILLING_CYCLES.find((c) => c.key === cycle) ?? BILLING_CYCLES[0];
  const monthly = Math.max(0, Number(plan.monthlyPriceMinorUnits) || 0);
  const regularMinorUnits = monthly * meta.months;

  let totalMinorUnits = regularMinorUnits;
  if (cycle === "3m") {
    totalMinorUnits = Math.max(0, Number(plan.price3mMinorUnits) || 0);
  } else if (cycle === "6m") {
    totalMinorUnits = Math.max(0, Number(plan.price6mMinorUnits) || 0);
  } else if (cycle === "12m") {
    totalMinorUnits = Math.max(0, Number(plan.price12mMinorUnits) || 0);
  }

  // If bundle price is 0 on a paid plan, fall back gracefully to regular multiplied price.
  if (monthly > 0 && totalMinorUnits === 0 && cycle !== "1m") {
    totalMinorUnits = regularMinorUnits;
  }

  const savingsMinorUnits = Math.max(0, regularMinorUnits - totalMinorUnits);
  const hasDiscount = regularMinorUnits > 0 && savingsMinorUnits > 0;
  const discountPercent = hasDiscount
    ? Math.round((savingsMinorUnits / regularMinorUnits) * 100)
    : 0;
  const effectiveMonthlyMinorUnits =
    meta.months > 0 ? Math.round(totalMinorUnits / meta.months) : totalMinorUnits;

  return {
    cycle: meta.key,
    months: meta.months,
    totalMinorUnits,
    regularMinorUnits,
    effectiveMonthlyMinorUnits,
    savingsMinorUnits,
    discountPercent,
    hasDiscount,
  };
}

export const ALL_PLAN_MODULES: readonly { key: string; label: string }[] = [
  { key: "menu", label: "Menu" },
  { key: "qr", label: "QR Codes" },
  { key: "tables", label: "Tables" },
  { key: "orders", label: "Orders" },
  { key: "kitchen", label: "Kitchen KDS" },
  { key: "billing", label: "Billing" },
  { key: "staff", label: "Staff" },
  { key: "inventory", label: "Inventory" },
  { key: "crm", label: "CRM" },
  { key: "hotel", label: "Hotel" },
  { key: "analytics", label: "Analytics" },
] as const;

export type RawPlanRow = {
  code: string;
  name: string;
  price_minor_units: number | string;
  trial_days?: number | null;
  price_3m_minor_units?: number | string | null;
  price_6m_minor_units?: number | string | null;
  price_12m_minor_units?: number | string | null;
  max_outlets: number;
  max_staff: number;
  max_qr_codes: number;
  is_active?: boolean | null;
  modules?: string[] | null;
};

export function getDefaultManagedPlans(): ManagedPlanDefinition[] {
  return DEFAULT_PLAN_DEFINITIONS.map((plan) => ({
    ...plan,
    modules: [...plan.modules],
    isActive: true,
  }));
}

function coerceBundlePrice(
  raw: number | string | null | undefined,
  fallback: number,
): number {
  if (raw == null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function mergePlanRowsWithDefaults(
  rows: readonly RawPlanRow[] | null | undefined,
): ManagedPlanDefinition[] {
  const rowMap = new Map<string, RawPlanRow>();
  for (const row of rows ?? []) {
    rowMap.set(row.code, row);
  }

  return VALID_PLAN_CODES.map((code) => {
    const fallback = DEFAULT_PLAN_DEFINITIONS.find((p) => p.code === code)!;
    const row = rowMap.get(code);
    if (!row) {
      return { ...fallback, modules: [...fallback.modules], isActive: true };
    }
    const validModules =
      Array.isArray(row.modules) && row.modules.length > 0
        ? row.modules
        : [...fallback.modules];
    return {
      code: row.code,
      name: row.name?.trim() || fallback.name,
      trialDays: Math.max(0, Number(row.trial_days ?? fallback.trialDays)),
      monthlyPriceMinorUnits: coerceBundlePrice(
        row.price_minor_units,
        fallback.monthlyPriceMinorUnits,
      ),
      price3mMinorUnits: coerceBundlePrice(
        row.price_3m_minor_units,
        fallback.price3mMinorUnits,
      ),
      price6mMinorUnits: coerceBundlePrice(
        row.price_6m_minor_units,
        fallback.price6mMinorUnits,
      ),
      price12mMinorUnits: coerceBundlePrice(
        row.price_12m_minor_units,
        fallback.price12mMinorUnits,
      ),
      maxOutlets: Math.max(1, Number(row.max_outlets ?? fallback.maxOutlets)),
      maxStaff: Math.max(1, Number(row.max_staff ?? fallback.maxStaff)),
      maxQrCodes: Math.max(1, Number(row.max_qr_codes ?? fallback.maxQrCodes)),
      modules: validModules,
      isActive: row.is_active !== false,
    };
  });
}
