export interface ComboCandidateItem {
  id: string;
  name: string;
  basePriceMinorUnits: number;
  dietaryType: string;
  categoryName: string;
  badgeLabel: string | null;
}

export interface ComboSelection {
  item: ComboCandidateItem;
  qty: number;
}

export const DEFAULT_COMBO_CATEGORY = "Combos & Offers";
export const COMBO_BADGE_LABEL = "COMBO";

export function isComboMenuItem(item: {
  badgeLabel?: string | null;
  categoryName?: string | null;
}): boolean {
  const badge = (item.badgeLabel ?? "").trim().toUpperCase();
  if (badge === COMBO_BADGE_LABEL || badge.includes("COMBO")) return true;
  const cat = (item.categoryName ?? "").trim().toLowerCase();
  return cat.includes("combo");
}

export function inferComboDietaryType(
  selections: readonly ComboSelection[],
): "veg" | "non_veg" | "egg" | "vegan" {
  const types = selections.map((s) => s.item.dietaryType);
  if (types.includes("non_veg")) return "non_veg";
  if (types.includes("egg")) return "egg";
  if (types.length > 0 && types.every((t) => t === "vegan")) return "vegan";
  return "veg";
}

export function computeComboRegularMinorUnits(
  selections: readonly ComboSelection[],
): number {
  let sum = 0;
  for (const s of selections) {
    if (s.qty > 0) {
      sum += s.item.basePriceMinorUnits * s.qty;
    }
  }
  return sum;
}

export function buildComboDescription(
  selections: readonly ComboSelection[],
  extraNote?: string,
): string {
  const parts = selections
    .filter((s) => s.qty > 0)
    .map((s) => `${s.qty}× ${s.item.name}`);
  const summary = parts.length > 0 ? `Includes: ${parts.join(" + ")}` : "";
  const note = (extraNote ?? "").trim();
  const combined = note && summary ? `${summary}. ${note}` : summary || note;
  return combined.slice(0, 300);
}
