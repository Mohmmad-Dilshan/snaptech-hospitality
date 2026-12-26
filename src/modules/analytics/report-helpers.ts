export type DateRangeKey = "today" | "7d" | "30d" | "all";

export interface AnalyticsOrderItem {
  itemName: string;
  quantity: number;
  lineTotalMinorUnits: number;
}

export interface AnalyticsOrderRecord {
  id: string;
  status: string;
  paymentStatus: string;
  subtotalMinorUnits: number;
  discountMinorUnits: number;
  taxMinorUnits: number;
  totalMinorUnits: number;
  createdAt: string;
  items: AnalyticsOrderItem[];
}

export interface TopDishSummary {
  itemName: string;
  quantity: number;
  revenueMinorUnits: number;
}

export function filterOrdersByRange(
  orders: readonly AnalyticsOrderRecord[],
  range: DateRangeKey,
  nowMs: number,
): AnalyticsOrderRecord[] {
  if (range === "all") return [...orders];
  let cutoffMs = 0;
  if (range === "today") {
    const today = new Date(nowMs);
    today.setHours(0, 0, 0, 0);
    cutoffMs = today.getTime();
  } else if (range === "7d") {
    cutoffMs = nowMs - 7 * 24 * 60 * 60 * 1000;
  } else {
    cutoffMs = nowMs - 30 * 24 * 60 * 60 * 1000;
  }
  return orders.filter((order) => new Date(order.createdAt).getTime() >= cutoffMs);
}

export function computeTopDishes(
  orders: readonly AnalyticsOrderRecord[],
  limit = 6,
): TopDishSummary[] {
  const totals = new Map<string, TopDishSummary>();
  for (const order of orders) {
    for (const item of order.items) {
      const existing = totals.get(item.itemName);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenueMinorUnits += item.lineTotalMinorUnits;
      } else {
        totals.set(item.itemName, {
          itemName: item.itemName,
          quantity: item.quantity,
          revenueMinorUnits: item.lineTotalMinorUnits,
        });
      }
    }
  }
  return Array.from(totals.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenueMinorUnits - a.revenueMinorUnits)
    .slice(0, limit);
}

export function buildOrdersCsv(orders: readonly AnalyticsOrderRecord[]): string {
  const header = "Order ID,Date,Status,Payment Status,Subtotal (INR),Discount (INR),GST (INR),Total (INR)";
  const rows = orders.map((o) =>
    [
      o.id,
      o.createdAt.slice(0, 10),
      o.status,
      o.paymentStatus,
      (o.subtotalMinorUnits / 100).toFixed(2),
      (o.discountMinorUnits / 100).toFixed(2),
      (o.taxMinorUnits / 100).toFixed(2),
      (o.totalMinorUnits / 100).toFixed(2),
    ].join(","),
  );
  return [header, ...rows].join("\n");
}
