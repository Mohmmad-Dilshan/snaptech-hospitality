export type WaterServiceMode = "free_only" | "both" | "paid_only";

export interface WaterServiceConfig {
  mode: WaterServiceMode;
  bottlePriceMinorUnits: number;
  bottleLabel: string;
}

export const WATER_SERVICE_MODES: readonly WaterServiceMode[] = [
  "free_only",
  "both",
  "paid_only",
];

export const DEFAULT_WATER_SERVICE_CONFIG: WaterServiceConfig = {
  mode: "both",
  bottlePriceMinorUnits: 0,
  bottleLabel: "Packaged Water Bottle",
};

export const FREE_WATER_NOTE = "Free RO / Regular Water";

export function resolveWaterServiceMode(
  raw: string | null | undefined,
): WaterServiceMode {
  if (raw === "free_only" || raw === "both" || raw === "paid_only") {
    return raw;
  }
  return "both";
}

export function clampWaterBottlePriceMinorUnits(
  raw: number | string | null | undefined,
): number {
  const num = typeof raw === "string" ? Number(raw) : raw;
  if (typeof num !== "number" || !Number.isFinite(num)) return 0;
  return Math.min(100_000, Math.max(0, Math.round(num)));
}

export function clampWaterQuantity(raw: number): number {
  if (!Number.isFinite(raw)) return 1;
  return Math.min(10, Math.max(1, Math.round(raw)));
}

export function resolveEffectiveBottlePrice(
  configPriceMinorUnits: number,
  matchedMenuItemPriceMinorUnits?: number | null,
): number {
  if (matchedMenuItemPriceMinorUnits != null && matchedMenuItemPriceMinorUnits > 0) {
    return Math.round(matchedMenuItemPriceMinorUnits);
  }
  return clampWaterBottlePriceMinorUnits(configPriceMinorUnits);
}

function formatRupeeShort(minorUnits: number): string {
  const rupees = minorUnits / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

export function formatWaterServiceNote(input: {
  kind: "free" | "bottle";
  quantity?: number;
  bottleLabel?: string;
  bottlePriceMinorUnits?: number;
}): string {
  if (input.kind === "free") {
    return FREE_WATER_NOTE;
  }
  const qty = clampWaterQuantity(input.quantity ?? 1);
  const label = input.bottleLabel?.trim() || DEFAULT_WATER_SERVICE_CONFIG.bottleLabel;
  const price = clampWaterBottlePriceMinorUnits(input.bottlePriceMinorUnits ?? 0);
  const priceSuffix =
    price > 0 ? ` (${formatRupeeShort(price)} each)` : " (Confirm price)";
  return `${qty}x ${label}${priceSuffix}`.slice(0, 160);
}

const WATER_BOTTLE_NAME_PATTERN =
  /\b(mineral water|packaged water|bottled water|drinking water|water bottle|bisleri|kinley|aquafina|rail neer)\b/i;

export function findWaterBottleMenuItem<
  T extends { id: string; name: string; basePriceMinorUnits: number },
>(items: readonly T[]): T | null {
  for (const item of items) {
    const trimmed = item.name.trim();
    if (WATER_BOTTLE_NAME_PATTERN.test(trimmed) || /^water$/i.test(trimmed)) {
      return item;
    }
  }
  return null;
}
