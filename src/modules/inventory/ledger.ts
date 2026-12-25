/**
 * Transactional inventory ledger helpers.
 * PRD Rule: Deductions must be consistent and reversible via auditable movements.
 */

export type InventoryMovementType =
  | "purchase"
  | "order_consumption"
  | "wastage"
  | "adjustment"
  | "reversal";

export function applyStockMovement(
  currentQuantity: number,
  quantityDelta: number,
): number {
  if (!Number.isSafeInteger(currentQuantity) || currentQuantity < 0) {
    throw new Error("Current quantity must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(quantityDelta)) {
    throw new Error("Movement delta must be an integer.");
  }
  const nextQuantity = currentQuantity + quantityDelta;
  if (nextQuantity < 0) {
    throw new Error(
      `Insufficient stock: cannot apply delta ${quantityDelta} to ${currentQuantity}.`,
    );
  }
  return nextQuantity;
}

export function isLowStock(
  quantityOnHand: number,
  reorderThreshold: number,
): boolean {
  return quantityOnHand <= reorderThreshold;
}
