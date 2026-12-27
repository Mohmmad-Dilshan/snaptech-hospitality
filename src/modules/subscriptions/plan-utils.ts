import {
  DEFAULT_PLAN_DEFINITIONS,
  type PlanEntitlements,
} from "./entitlements.ts";
import { VALID_PLAN_CODES } from "../features/constants.ts";

export interface ManagedPlanDefinition extends PlanEntitlements {
  isActive: boolean;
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
      monthlyPriceMinorUnits: Math.max(
        0,
        Number(row.price_minor_units ?? fallback.monthlyPriceMinorUnits),
      ),
      maxOutlets: Math.max(1, Number(row.max_outlets ?? fallback.maxOutlets)),
      maxStaff: Math.max(1, Number(row.max_staff ?? fallback.maxStaff)),
      maxQrCodes: Math.max(1, Number(row.max_qr_codes ?? fallback.maxQrCodes)),
      modules: validModules,
      isActive: row.is_active !== false,
    };
  });
}
