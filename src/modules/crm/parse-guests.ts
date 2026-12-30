import { normalizePhoneKey } from "./loyalty.ts";

export interface RawOrderForGuest {
  totalMinorUnits: number;
  status: string;
  customerNotes: string | null;
  createdAt: string;
}

export interface GuestSummary {
  key: string;
  name: string;
  phone: string | null;
  visitCount: number;
  totalSpendMinorUnits: number;
  lastVisitAt: string;
  lastSource: string | null;
}

function isPhoneSegment(seg: string): boolean {
  const digits = seg.replaceAll(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 && /^\+?[\d\s-]+$/.test(seg);
}

/**
 * Extracts structured guest name/phone/source from orders.customer_notes formatted by
 * formatCustomerOrderNotes: "[Table 04] Rahul · 9876543210 — Less spicy".
 */
export function parseGuestFromNotes(notes: string | null): {
  source: string | null;
  name: string | null;
  phone: string | null;
} {
  if (!notes) return { source: null, name: null, phone: null };
  const trimmed = notes.trim();

  let source: string | null = null;
  let remainder = trimmed;
  if (trimmed.startsWith("[")) {
    const closeIdx = trimmed.indexOf("]");
    if (closeIdx > 1) {
      source = trimmed.slice(1, closeIdx).trim();
      remainder = trimmed.slice(closeIdx + 1).trim();
    }
  }

  const beforeDash = remainder.split("—")[0]?.trim() ?? "";
  if (!beforeDash) return { source, name: null, phone: null };

  // Also support legacy "Guest: Name (9876543210)" format without regex backtracking
  if (beforeDash.toLowerCase().startsWith("guest:")) {
    const body = beforeDash.slice(6).trim();
    const openIdx = body.indexOf("(");
    const closeIdx = openIdx >= 0 ? body.indexOf(")", openIdx + 1) : -1;
    if (openIdx >= 0 && closeIdx > openIdx) {
      return {
        source,
        name: body.slice(0, openIdx).trim() || null,
        phone: body.slice(openIdx + 1, closeIdx).trim() || null,
      };
    }
  }

  const segments = beforeDash.split("·").map((s) => s.trim()).filter(Boolean);
  let name: string | null = null;
  let phone: string | null = null;

  for (const seg of segments) {
    if (isPhoneSegment(seg)) {
      phone = seg;
    } else if (!name) {
      name = seg;
    }
  }

  return { source, name, phone };
}

function upsertGuestRecord(
  guests: Map<string, GuestSummary>,
  order: RawOrderForGuest,
): void {
  if (order.status === "cancelled") return;
  const parsed = parseGuestFromNotes(order.customerNotes);
  if (!parsed.name && !parsed.phone) return;

  const canonicalPhone = normalizePhoneKey(parsed.phone);
  const rawDigits = parsed.phone?.replaceAll(/\D/g, "") ?? "";
  const phoneKey = canonicalPhone || rawDigits;
  const key = phoneKey
    ? `phone:${phoneKey}`
    : `name:${(parsed.name ?? "").toLowerCase()}`;

  const existing = guests.get(key);
  if (!existing) {
    guests.set(key, {
      key,
      name: parsed.name ?? "Guest",
      phone: canonicalPhone || parsed.phone,
      visitCount: 1,
      totalSpendMinorUnits: order.totalMinorUnits,
      lastVisitAt: order.createdAt,
      lastSource: parsed.source,
    });
    return;
  }

  existing.visitCount += 1;
  existing.totalSpendMinorUnits += order.totalMinorUnits;
  if (order.createdAt > existing.lastVisitAt) {
    existing.lastVisitAt = order.createdAt;
    existing.lastSource = parsed.source ?? existing.lastSource;
  }
  existing.phone ??= canonicalPhone || parsed.phone;
  if (existing.name === "Guest" && parsed.name) {
    existing.name = parsed.name;
  }
}

export function buildGuestDirectory(orders: readonly RawOrderForGuest[]): GuestSummary[] {
  const guests = new Map<string, GuestSummary>();
  for (const order of orders) {
    upsertGuestRecord(guests, order);
  }
  return Array.from(guests.values()).sort(
    (a, b) => b.totalSpendMinorUnits - a.totalSpendMinorUnits || b.visitCount - a.visitCount,
  );
}
