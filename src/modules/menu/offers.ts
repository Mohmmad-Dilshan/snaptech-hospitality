export interface DiscountInfo {
  hasDiscount: boolean;
  discountPercent: number;
  savingsMinorUnits: number;
}

export const MENU_BADGE_OPTIONS = [
  "Bestseller",
  "Chef's Special",
  "Must Try",
  "New",
  "Spicy",
  "Combo",
] as const;

/**
 * Computes integer-paise offer discount metrics when a compare-at (MRP / cut) price
 * is strictly greater than the active selling/offer price.
 */
export function computeDiscountInfo(
  sellingPriceMinorUnits: number,
  compareAtPriceMinorUnits: number | null | undefined,
): DiscountInfo {
  if (
    compareAtPriceMinorUnits == null ||
    !Number.isFinite(compareAtPriceMinorUnits) ||
    !Number.isFinite(sellingPriceMinorUnits) ||
    sellingPriceMinorUnits < 0 ||
    compareAtPriceMinorUnits <= sellingPriceMinorUnits
  ) {
    return {
      hasDiscount: false,
      discountPercent: 0,
      savingsMinorUnits: 0,
    };
  }

  const savings = Math.round(compareAtPriceMinorUnits - sellingPriceMinorUnits);
  const percent = Math.round((savings / compareAtPriceMinorUnits) * 100);

  return {
    hasDiscount: savings > 0 && percent > 0,
    discountPercent: Math.min(99, percent),
    savingsMinorUnits: savings,
  };
}
