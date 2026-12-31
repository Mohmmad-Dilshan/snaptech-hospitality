const SAFE_MENU_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/;

export function normalizeMenuSlug(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

export function isValidMenuSlug(raw: string | null | undefined): boolean {
  const clean = normalizeMenuSlug(raw);
  return clean.length >= 2 && clean.length <= 100 && SAFE_MENU_SLUG_PATTERN.test(clean);
}

export function buildCleanMenuPath(slug: string | null | undefined): string | null {
  const clean = normalizeMenuSlug(slug);
  if (!isValidMenuSlug(clean)) return null;
  return `/m/${encodeURIComponent(clean)}`;
}
