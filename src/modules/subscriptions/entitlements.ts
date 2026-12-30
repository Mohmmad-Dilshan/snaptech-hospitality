/**
 * Server-side subscription entitlement checks & default plan pricing.
 * Stored in integer paise (minor units) to avoid floating-point errors.
 */

export type BillingCycle = "1m" | "3m" | "6m" | "12m";

export interface PlanEntitlements {
  code: string;
  name: string;
  trialDays: number;
  monthlyPriceMinorUnits: number;
  price3mMinorUnits: number;
  price6mMinorUnits: number;
  price12mMinorUnits: number;
  maxOutlets: number;
  maxStaff: number;
  maxQrCodes: number;
  modules: readonly string[];
}

export const DEFAULT_PLAN_DEFINITIONS: readonly PlanEntitlements[] = [
  {
    code: "free",
    name: "Free Trial",
    trialDays: 30,
    monthlyPriceMinorUnits: 0,
    price3mMinorUnits: 0,
    price6mMinorUnits: 0,
    price12mMinorUnits: 0,
    maxOutlets: 1,
    maxStaff: 3,
    maxQrCodes: 10,
    modules: ["menu", "qr"],
  },
  {
    code: "starter",
    name: "Starter",
    trialDays: 30,
    monthlyPriceMinorUnits: 69900,
    price3mMinorUnits: 150000,
    price6mMinorUnits: 279900,
    price12mMinorUnits: 499900,
    maxOutlets: 1,
    maxStaff: 8,
    maxQrCodes: 30,
    modules: ["menu", "qr", "tables", "orders"],
  },
  {
    code: "professional",
    name: "Professional",
    trialDays: 30,
    monthlyPriceMinorUnits: 99900,
    price3mMinorUnits: 249900,
    price6mMinorUnits: 449900,
    price12mMinorUnits: 799900,
    maxOutlets: 3,
    maxStaff: 25,
    maxQrCodes: 150,
    modules: ["menu", "qr", "tables", "orders", "kitchen", "billing", "staff", "analytics"],
  },
  {
    code: "business_hotel",
    name: "Business / Hotel",
    trialDays: 30,
    monthlyPriceMinorUnits: 199900,
    price3mMinorUnits: 499900,
    price6mMinorUnits: 899900,
    price12mMinorUnits: 1599900,
    maxOutlets: 10,
    maxStaff: 100,
    maxQrCodes: 500,
    modules: [
      "menu",
      "qr",
      "tables",
      "orders",
      "kitchen",
      "billing",
      "staff",
      "inventory",
      "crm",
      "hotel",
      "analytics",
    ],
  },
] as const;

export function hasModuleEntitlement(plan: PlanEntitlements, moduleKey: string): boolean {
  return plan.modules.includes(moduleKey);
}

export function checkQuota(currentCount: number, maxAllowed: number): {
  allowed: boolean;
  remaining: number;
} {
  const remaining = Math.max(0, maxAllowed - currentCount);
  return {
    allowed: currentCount < maxAllowed,
    remaining,
  };
}

export function assertQuota(
  resourceName: string,
  currentCount: number,
  maxAllowed: number,
): void {
  const result = checkQuota(currentCount, maxAllowed);
  if (!result.allowed) {
    throw new Error(
      `Plan limit reached: cannot add another ${resourceName} (${currentCount}/${maxAllowed}).`,
    );
  }
}
