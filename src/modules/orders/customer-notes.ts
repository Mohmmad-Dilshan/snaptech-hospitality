export interface ParsedCustomerOrderNotes {
  sourceLabel: string | null;
  guestName: string | null;
  guestPhone: string | null;
  kitchenNote: string | null;
}

export function formatCustomerOrderNotes(params: {
  qrLabel: string;
  customerName?: string | null;
  customerPhone?: string | null;
  notes?: string | null;
}): string {
  const parts: string[] = [`[${params.qrLabel.trim()}]`];

  const name = params.customerName?.trim();
  const phone = params.customerPhone?.trim();
  if (name && phone) {
    parts.push(`${name} · ${phone}`);
  } else if (name) {
    parts.push(name);
  } else if (phone) {
    parts.push(phone);
  }

  const note = params.notes?.trim();
  if (note) {
    return `${parts.join(" ")} — ${note}`;
  }
  return parts.join(" ");
}

function splitPhone(raw: string): { name: string | null; phone: string | null } {
  const phoneMatch = /(\+?\d[\d\s-]{8,14}\d)/.exec(raw);
  const phone = phoneMatch ? phoneMatch[1].replaceAll(/[\s-]/g, "") : null;
  const cleaned = raw
    .replace(phoneMatch?.[1] ?? "", "")
    .replaceAll(/[()·|]/g, " ")
    .replace(/^guest:\s*/i, "")
    .trim();
  return { name: cleaned || null, phone };
}

/**
 * Parses both live QR notes (`[Table 2] Rahul · 9876543210 — less spicy`)
 * and seeded demo notes (`Guest: Rahul Sharma (9876543210)`) cleanly.
 */
export function parseCustomerOrderNotes(
  raw: string | null | undefined,
): ParsedCustomerOrderNotes {
  if (!raw?.trim()) {
    return { sourceLabel: null, guestName: null, guestPhone: null, kitchenNote: null };
  }

  let rest = raw.trim();
  let sourceLabel: string | null = null;
  let kitchenNote: string | null = null;

  const bracketMatch = /^\[([^\]]{1,40})\]\s*/.exec(rest);
  if (bracketMatch) {
    sourceLabel = bracketMatch[1].trim();
    rest = rest.slice(bracketMatch[0].length).trim();
  }

  const dashIdx = rest.indexOf(" — ");
  if (dashIdx !== -1) {
    kitchenNote = rest.slice(dashIdx + 3).trim() || null;
    rest = rest.slice(0, dashIdx).trim();
  } else if (/^note:\s*/i.test(rest)) {
    kitchenNote = rest.replace(/^note:\s*/i, "").trim() || null;
    rest = "";
  }

  const { name, phone } = rest ? splitPhone(rest) : { name: null, phone: null };
  return {
    sourceLabel,
    guestName: name,
    guestPhone: phone,
    kitchenNote,
  };
}
