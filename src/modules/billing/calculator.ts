import {
  addMinorUnits,
  calculateTaxMinorUnits,
  toMinorUnits,
  type MinorUnits,
} from "../../lib/money.ts";

export interface BillCalculationInput {
  subtotalMinorUnits: number;
  discountMinorUnits?: number;
  serviceChargeBasisPoints?: number;
  taxRateBasisPoints?: number;
}

export interface BillCalculationResult {
  subtotalMinorUnits: MinorUnits;
  discountMinorUnits: MinorUnits;
  taxableMinorUnits: MinorUnits;
  serviceChargeMinorUnits: MinorUnits;
  taxMinorUnits: MinorUnits;
  totalMinorUnits: MinorUnits;
}

/**
 * Computes itemized bill totals in integer paise.
 * Discounts are clamped to subtotal so taxable amount is never negative.
 */
export function calculateBillTotals(
  input: BillCalculationInput,
): BillCalculationResult {
  const subtotal = toMinorUnits(input.subtotalMinorUnits);
  if (subtotal < 0) {
    throw new Error("Subtotal cannot be negative.");
  }

  const rawDiscount = toMinorUnits(input.discountMinorUnits ?? 0);
  if (rawDiscount < 0) {
    throw new Error("Discount cannot be negative.");
  }
  const discount = toMinorUnits(Math.min(rawDiscount, subtotal));

  const taxable = toMinorUnits(subtotal - discount);
  const serviceCharge = calculateTaxMinorUnits(
    taxable,
    input.serviceChargeBasisPoints ?? 0,
  );
  const tax = calculateTaxMinorUnits(taxable, input.taxRateBasisPoints ?? 0);
  const total = addMinorUnits(taxable, serviceCharge, tax);

  return {
    subtotalMinorUnits: subtotal,
    discountMinorUnits: discount,
    taxableMinorUnits: taxable,
    serviceChargeMinorUnits: serviceCharge,
    taxMinorUnits: tax,
    totalMinorUnits: total,
  };
}

/**
 * Splits a bill evenly across `ways` guests while preserving exact integer paise sum.
 * Any remainder paise are distributed 1 paisa each to the first shares.
 */
export function splitBillEvenly(
  totalMinorUnits: number,
  ways: number,
): MinorUnits[] {
  const total = toMinorUnits(totalMinorUnits);
  if (total < 0) {
    throw new Error("Bill total cannot be negative.");
  }
  if (!Number.isSafeInteger(ways) || ways < 1) {
    throw new Error("Split count must be a positive integer.");
  }

  const baseShare = Math.floor(total / ways);
  const remainder = total % ways;

  return Array.from({ length: ways }, (_, index) =>
    toMinorUnits(baseShare + (index < remainder ? 1 : 0)),
  );
}
