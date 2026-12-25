import { toMinorUnits, type MinorUnits } from "../../lib/money.ts";

export interface SalesSummaryInput {
  grossOrderValueMinorUnits: number;
  discountsMinorUnits: number;
  taxesMinorUnits: number;
  refundsMinorUnits: number;
}

export interface SalesSummaryResult {
  grossOrderValueMinorUnits: MinorUnits;
  discountsMinorUnits: MinorUnits;
  taxesMinorUnits: MinorUnits;
  refundsMinorUnits: MinorUnits;
  netSalesMinorUnits: MinorUnits;
}

/**
 * Consistent financial analytics definition (PRD Section 14).
 * Net sales = Gross Order Value - Discounts - Refunds (excluding collected taxes).
 */
export function computeSalesSummary(
  input: SalesSummaryInput,
): SalesSummaryResult {
  const gross = toMinorUnits(input.grossOrderValueMinorUnits);
  const discounts = toMinorUnits(input.discountsMinorUnits);
  const taxes = toMinorUnits(input.taxesMinorUnits);
  const refunds = toMinorUnits(input.refundsMinorUnits);

  const netSales = toMinorUnits(gross - discounts - refunds);

  return {
    grossOrderValueMinorUnits: gross,
    discountsMinorUnits: discounts,
    taxesMinorUnits: taxes,
    refundsMinorUnits: refunds,
    netSalesMinorUnits: netSales,
  };
}
