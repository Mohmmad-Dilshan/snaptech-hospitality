export type QrPerPage = 1 | 2 | 4 | 6 | 9 | 12;

export interface QrPrintLayoutSpec {
  perPage: QrPerPage;
  label: string;
  gridLabel: string;
  cols: number;
  rows: number;
  gapMm: number;
  qrMm: number;
  cardPadMm: number;
  heroPadMm: number;
  brandPt: number;
  eyebrowPt: number;
  pillPt: number;
  labelPt: number;
  subPt: number;
  footPt: number;
  showSteps: boolean;
  showEyebrow: boolean;
}

export const QR_PRINT_LAYOUTS: readonly QrPrintLayoutSpec[] = [
  {
    perPage: 1,
    label: "Large",
    gridLabel: "1×1",
    cols: 1,
    rows: 1,
    gapMm: 0,
    qrMm: 78,
    cardPadMm: 10,
    heroPadMm: 12,
    brandPt: 22,
    eyebrowPt: 8,
    pillPt: 10,
    labelPt: 24,
    subPt: 10,
    footPt: 7.5,
    showSteps: true,
    showEyebrow: true,
  },
  {
    perPage: 2,
    label: "Big",
    gridLabel: "1×2",
    cols: 1,
    rows: 2,
    gapMm: 8,
    qrMm: 58,
    cardPadMm: 6,
    heroPadMm: 8,
    brandPt: 16,
    eyebrowPt: 7,
    pillPt: 8.5,
    labelPt: 18,
    subPt: 8.5,
    footPt: 6.5,
    showSteps: true,
    showEyebrow: true,
  },
  {
    perPage: 4,
    label: "Medium",
    gridLabel: "2×2",
    cols: 2,
    rows: 2,
    gapMm: 7,
    qrMm: 46,
    cardPadMm: 5,
    heroPadMm: 7,
    brandPt: 13,
    eyebrowPt: 6,
    pillPt: 7,
    labelPt: 14,
    subPt: 7.5,
    footPt: 5.5,
    showSteps: true,
    showEyebrow: true,
  },
  {
    perPage: 6,
    label: "Compact",
    gridLabel: "2×3",
    cols: 2,
    rows: 3,
    gapMm: 5,
    qrMm: 36,
    cardPadMm: 4,
    heroPadMm: 5,
    brandPt: 10.5,
    eyebrowPt: 5.5,
    pillPt: 6,
    labelPt: 12,
    subPt: 6.5,
    footPt: 5,
    showSteps: false,
    showEyebrow: false,
  },
  {
    perPage: 9,
    label: "Mini",
    gridLabel: "3×3",
    cols: 3,
    rows: 3,
    gapMm: 4.5,
    qrMm: 29,
    cardPadMm: 3,
    heroPadMm: 4,
    brandPt: 8.5,
    eyebrowPt: 5,
    pillPt: 5.5,
    labelPt: 10,
    subPt: 6,
    footPt: 4.5,
    showSteps: false,
    showEyebrow: false,
  },
  {
    perPage: 12,
    label: "Sticker",
    gridLabel: "3×4",
    cols: 3,
    rows: 4,
    gapMm: 3.5,
    qrMm: 24,
    cardPadMm: 2.5,
    heroPadMm: 3,
    brandPt: 7.5,
    eyebrowPt: 4.5,
    pillPt: 5,
    labelPt: 9,
    subPt: 5.5,
    footPt: 4,
    showSteps: false,
    showEyebrow: false,
  },
];

const LAYOUT_MAP = new Map<QrPerPage, QrPrintLayoutSpec>(
  QR_PRINT_LAYOUTS.map((spec) => [spec.perPage, spec]),
);

export const DEFAULT_QR_PER_PAGE: QrPerPage = 6;

export function getQrPrintLayout(perPage: QrPerPage): QrPrintLayoutSpec {
  return LAYOUT_MAP.get(perPage) ?? QR_PRINT_LAYOUTS[3];
}

export function chunkPrintableCards<T>(
  items: readonly T[],
  perPage: QrPerPage,
): T[][] {
  const size = Math.max(1, perPage);
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

export function expandCardCopies<T>(
  items: readonly T[],
  copiesPerQr: number,
): T[] {
  const count = Math.min(24, Math.max(1, Math.round(copiesPerQr || 1)));
  if (count === 1) return [...items];
  const expanded: T[] = [];
  for (const item of items) {
    for (let i = 0; i < count; i += 1) {
      expanded.push(item);
    }
  }
  return expanded;
}

export function getFillPageCopies(selectedCount: number, perPage: QrPerPage): number {
  if (selectedCount <= 0) return 1;
  return Math.max(1, Math.min(24, Math.floor(perPage / selectedCount) || 1));
}

export function countA4Pages(cardCount: number, perPage: QrPerPage): number {
  if (cardCount <= 0) return 0;
  return Math.ceil(cardCount / Math.max(1, perPage));
}
