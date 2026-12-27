export interface VenueSocialLinks {
  instagramUrl?: string | null;
  whatsappNumber?: string | null;
  mapsUrl?: string | null;
  facebookUrl?: string | null;
}

export interface ResolvedSocialLink {
  key: "instagram" | "whatsapp" | "maps" | "facebook";
  label: string;
  href: string;
}

export function isSafeHttpUrl(raw?: string | null): boolean {
  const val = raw?.trim() ?? "";
  return val.startsWith("https://") || val.startsWith("http://");
}

export function buildWhatsAppHref(raw?: string | null): string | null {
  const val = raw?.trim() ?? "";
  if (!val) return null;
  if (val.startsWith("https://wa.me/") || val.startsWith("https://api.whatsapp.com/")) {
    return val;
  }
  const digits = val.replaceAll(/\D+/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}`;
}

export function resolveVenueSocialLinks(links: VenueSocialLinks): ResolvedSocialLink[] {
  const resolved: ResolvedSocialLink[] = [];
  if (isSafeHttpUrl(links.instagramUrl)) {
    resolved.push({ key: "instagram", label: "Instagram", href: links.instagramUrl!.trim() });
  }
  const waHref = buildWhatsAppHref(links.whatsappNumber);
  if (waHref) {
    resolved.push({ key: "whatsapp", label: "WhatsApp", href: waHref });
  }
  if (isSafeHttpUrl(links.mapsUrl)) {
    resolved.push({ key: "maps", label: "Google Maps", href: links.mapsUrl!.trim() });
  }
  if (isSafeHttpUrl(links.facebookUrl)) {
    resolved.push({ key: "facebook", label: "Facebook", href: links.facebookUrl!.trim() });
  }
  return resolved;
}
