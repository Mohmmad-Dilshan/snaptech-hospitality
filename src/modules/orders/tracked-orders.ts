export const MAX_TRACKED_ORDERS = 15;
export const ORDER_NUMBER_PATTERN = /^ORD-[A-Z0-9]{4,12}$/;

const TERMINAL_ORDER_STATUSES = new Set(["served", "completed", "cancelled"]);

export function normalizeOrderNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  return ORDER_NUMBER_PATTERN.test(cleaned) ? cleaned : null;
}

export function isTerminalOrderStatus(status: string): boolean {
  return TERMINAL_ORDER_STATUSES.has(status);
}

/**
 * Combines the new JSON-array localStorage entry with the legacy single-order key,
 * validates every order code, deduplicates (keeping first / newest position), and caps length.
 */
export function parseStoredOrderNumbers(
  rawList: string | null,
  legacySingle: string | null = null,
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const pushIfValid = (candidate: unknown) => {
    if (typeof candidate !== "string") return;
    const normalized = normalizeOrderNumber(candidate);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    result.push(normalized);
  };

  if (rawList) {
    try {
      const parsed: unknown = JSON.parse(rawList);
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          pushIfValid(entry);
          if (result.length >= MAX_TRACKED_ORDERS) return result;
        }
      }
    } catch {
      // Ignore malformed JSON and still recover legacy single key below.
    }
  }

  if (result.length < MAX_TRACKED_ORDERS) {
    pushIfValid(legacySingle);
  }

  return result;
}

/**
 * Prepends a newly placed order number (newest first), deduplicates, and caps list size.
 */
export function addTrackedOrderNumber(
  existing: readonly string[],
  nextOrderNumber: string,
): string[] {
  const normalized = normalizeOrderNumber(nextOrderNumber);
  if (!normalized) return [...existing].slice(0, MAX_TRACKED_ORDERS);

  const result: string[] = [normalized];
  const seen = new Set<string>([normalized]);
  for (const item of existing) {
    const clean = normalizeOrderNumber(item);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= MAX_TRACKED_ORDERS) break;
  }
  return result;
}

/**
 * Parses comma-separated `orderNumbers` query parameter for batch status lookups.
 */
export function parseOrderNumbersQuery(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const result: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const clean = normalizeOrderNumber(part);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= MAX_TRACKED_ORDERS) break;
  }
  return result;
}

export interface TrackedOrderSummary {
  totalCount: number;
  activeCount: number;
  nonCancelledCount: number;
  combinedTotalMinorUnits: number;
  unpaidTotalMinorUnits: number;
  hasCancelled: boolean;
}

export function summarizeTrackedOrders(
  orders: readonly {
    status: string;
    paymentStatus?: string;
    totalMinorUnits: number;
  }[],
): TrackedOrderSummary {
  let activeCount = 0;
  let nonCancelledCount = 0;
  let combinedTotalMinorUnits = 0;
  let unpaidTotalMinorUnits = 0;
  let hasCancelled = false;

  for (const ord of orders) {
    if (!isTerminalOrderStatus(ord.status)) {
      activeCount += 1;
    }
    if (ord.status === "cancelled") {
      hasCancelled = true;
      continue;
    }
    nonCancelledCount += 1;
    combinedTotalMinorUnits += ord.totalMinorUnits;
    if (ord.paymentStatus !== "paid") {
      unpaidTotalMinorUnits += ord.totalMinorUnits;
    }
  }

  return {
    totalCount: orders.length,
    activeCount,
    nonCancelledCount,
    combinedTotalMinorUnits,
    unpaidTotalMinorUnits,
    hasCancelled,
  };
}
