import {
  addMinorUnits,
  calculateTaxMinorUnits,
  toMinorUnits,
  type MinorUnits,
} from "../../lib/money.ts";

export interface PricedMenuSelection {
  itemName: string;
  isAvailable: boolean;
  unitPriceMinorUnits: number;
  modifierDeltasMinorUnits: readonly number[];
  quantity: number;
  taxRateBasisPoints: number;
}

export interface CalculatedLineTotal {
  unitTotalMinorUnits: MinorUnits;
  subtotalMinorUnits: MinorUnits;
  taxMinorUnits: MinorUnits;
  totalMinorUnits: MinorUnits;
}

/**
 * Server-side menu line calculation using integer paise.
 * PRD Rule: Unavailable products cannot be ordered; displayed prices must match server calculation.
 */
export function calculateMenuLineTotal(
  selection: PricedMenuSelection,
): CalculatedLineTotal {
  if (!selection.isAvailable) {
    throw new Error(`Item "${selection.itemName}" is currently unavailable.`);
  }
  if (!Number.isSafeInteger(selection.quantity) || selection.quantity <= 0) {
    throw new Error("Quantity must be a positive integer.");
  }

  const unitTotal = addMinorUnits(
    selection.unitPriceMinorUnits,
    ...selection.modifierDeltasMinorUnits,
  );
  const subtotal = toMinorUnits(unitTotal * selection.quantity);
  const tax = calculateTaxMinorUnits(subtotal, selection.taxRateBasisPoints);
  const total = addMinorUnits(subtotal, tax);

  return {
    unitTotalMinorUnits: unitTotal,
    subtotalMinorUnits: subtotal,
    taxMinorUnits: tax,
    totalMinorUnits: total,
  };
}
