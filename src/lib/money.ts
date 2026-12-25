/**
 * Strict integer minor-unit currency utilities (e.g., paise for INR).
 * PRD Rule: Never use floating-point arithmetic for financial calculations.
 */

export type MinorUnits = number & { readonly __brand: "MinorUnits" };

export function toMinorUnits(value: number): MinorUnits {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Expected safe integer minor units, received: ${value}`);
  }
  return value as MinorUnits;
}

export function rupeesToPaise(rupees: number): MinorUnits {
  if (!Number.isFinite(rupees)) {
    throw new Error(`Invalid rupee amount: ${rupees}`);
  }
  return toMinorUnits(Math.round(rupees * 100));
}

export function addMinorUnits(...amounts: number[]): MinorUnits {
  let total = 0;
  for (const amount of amounts) {
    total += toMinorUnits(amount);
  }
  return toMinorUnits(total);
}

export function calculateTaxMinorUnits(
  taxableMinorUnits: number,
  rateBasisPoints: number,
): MinorUnits {
  // rateBasisPoints: e.g., 500 = 5.00%, 1800 = 18.00%
  const base = toMinorUnits(taxableMinorUnits);
  if (!Number.isSafeInteger(rateBasisPoints) || rateBasisPoints < 0) {
    throw new Error(`Invalid tax rate basis points: ${rateBasisPoints}`);
  }
  return toMinorUnits(Math.round((base * rateBasisPoints) / 10000));
}

export function formatINR(paise: number): string {
  const safePaise = toMinorUnits(paise);
  const formatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(safePaise / 100);
}
