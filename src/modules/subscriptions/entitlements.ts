/**
 * Server-side subscription entitlement checks.
 * PRD Rule: Never rely only on frontend hiding. All limits must be enforced server-side.
 *
 * Pricing figures are unvalidated PRD hypotheses stored in paise (minor units).
 */

export interface PlanEntitlements {
  code: string;
  name: string;
  monthlyPriceMinorUnits: number;
  maxOutlets: number;
  maxStaff: number;
  maxQrCodes: number;
  modules: readonly string[];
}

export const DEFAULT_PLAN_DEFINITIONS: readonly PlanEntitlements[] = [
  {
    code: "free",
    name: "Free",
    monthlyPriceMinorUnits: 0,
    maxOutlets: 1,
    maxStaff: 3,
    maxQrCodes: 10,
    modules: ["menu", "qr"],
  },
  {
    code: "starter",
    name: "Starter",
    monthlyPriceMinorUnits: 49900,
    maxOutlets: 1,
    maxStaff: 8,
    maxQrCodes: 30,
    modules: ["menu", "qr", "tables", "orders"],
  },
  {
    code: "professional",
    name: "Professional",
    monthlyPriceMinorUnits: 99900,
    maxOutlets: 3,
    maxStaff: 25,
    maxQrCodes: 150,
    modules: ["menu", "qr", "tables", "orders", "kitchen", "billing", "staff", "analytics"],
  },
  {
    code: "business_hotel",
    name: "Business / Hotel",
    monthlyPriceMinorUnits: 199900,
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
