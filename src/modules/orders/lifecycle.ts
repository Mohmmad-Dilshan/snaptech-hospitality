import type { OrderStatus } from "../../config/app.ts";

/**
 * Finite-state machine for Order Lifecycle.
 * PRD: Pending -> Confirmed -> Preparing -> Ready -> Served -> Completed / Cancelled
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "cancelled"],
  served: ["completed"],
  completed: [],
  cancelled: [],
};

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): boolean {
  return ALLOWED_ORDER_TRANSITIONS[fromStatus].includes(toStatus);
}

export function assertOrderStatusTransition(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): void {
  if (!canTransitionOrderStatus(fromStatus, toStatus)) {
    throw new Error(
      `Invalid order transition: cannot move from "${fromStatus}" to "${toStatus}".`,
    );
  }
}

export const KDS_WORKFLOW_STEPS = [
  { key: "new", label: "New Order" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
] as const;

export function isValidIdempotencyKey(key: string): boolean {
  return /^[a-zA-Z0-9_-]{16,128}$/.test(key);
}
