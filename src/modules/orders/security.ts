export const DEFAULT_ORDER_RATE_LIMIT_PER_MIN = 8;
export const MIN_ORDER_RATE_LIMIT_PER_MIN = 2;
export const MAX_ORDER_RATE_LIMIT_PER_MIN = 60;

export interface OrderSecurityConfig {
  tablePinEnabled: boolean;
  tablePinCode: string | null;
  orderRateLimitPerMin: number;
}

export const DEFAULT_ORDER_SECURITY_CONFIG: OrderSecurityConfig = {
  tablePinEnabled: false,
  tablePinCode: null,
  orderRateLimitPerMin: DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
};

/**
 * Normalizes user input into an exact 4-digit numeric PIN or "" if invalid.
 */
export function normalizeTablePin(raw: string | null | undefined): string {
  if (!raw) return "";
  const digits = raw.replaceAll(/\D/g, "");
  return /^\d{4}$/.test(digits) ? digits : "";
}

/**
 * Generates a fresh 4-digit PIN between 1000 and 9999 using Web Crypto when available.
 */
export function generateTablePin(): string {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return String(1000 + (buf[0]! % 9000));
  }
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function clampOrderRateLimit(raw: number | null | undefined): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_ORDER_RATE_LIMIT_PER_MIN;
  return Math.min(
    MAX_ORDER_RATE_LIMIT_PER_MIN,
    Math.max(MIN_ORDER_RATE_LIMIT_PER_MIN, Math.floor(num)),
  );
}

export interface RawUnpaidOrderForTableBill {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalMinorUnits: number;
  taxMinorUnits: number;
  sourceLabel: string | null;
  guestName: string | null;
  createdAt: string;
  items: Array<{
    itemName: string;
    quantity: number;
    lineTotalMinorUnits: number;
  }>;
}

export interface TableBillGroup {
  key: string;
  tableLabel: string;
  orderCount: number;
  orderIds: string[];
  totalMinorUnits: number;
  taxMinorUnits: number;
  oldestCreatedAt: string;
  newestCreatedAt: string;
  orders: RawUnpaidOrderForTableBill[];
}

/**
 * Groups active unpaid orders by table/room label so 2-3 friends ordering
 * separately at the same table can be settled together as one combined bill.
 */
export function groupUnpaidOrdersByTable(
  orders: readonly RawUnpaidOrderForTableBill[],
): TableBillGroup[] {
  const groups = new Map<string, TableBillGroup>();

  for (const order of orders) {
    if (order.status === "cancelled" || order.paymentStatus === "paid") continue;
    const label = order.sourceLabel?.trim() || "Unassigned / Counter";
    const key = label.toLowerCase();
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
        key,
        tableLabel: label,
        orderCount: 1,
        orderIds: [order.id],
        totalMinorUnits: order.totalMinorUnits,
        taxMinorUnits: order.taxMinorUnits,
        oldestCreatedAt: order.createdAt,
        newestCreatedAt: order.createdAt,
        orders: [order],
      });
      continue;
    }

    existing.orderCount += 1;
    existing.orderIds.push(order.id);
    existing.totalMinorUnits += order.totalMinorUnits;
    existing.taxMinorUnits += order.taxMinorUnits;
    if (order.createdAt < existing.oldestCreatedAt) {
      existing.oldestCreatedAt = order.createdAt;
    }
    if (order.createdAt > existing.newestCreatedAt) {
      existing.newestCreatedAt = order.createdAt;
    }
    existing.orders.push(order);
  }

  return Array.from(groups.values()).sort(
    (a, b) => b.orderCount - a.orderCount || b.totalMinorUnits - a.totalMinorUnits,
  );
}
