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
