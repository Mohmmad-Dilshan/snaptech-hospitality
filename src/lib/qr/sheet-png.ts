import {
  DEFAULT_QR_PER_PAGE,
  chunkPrintableCards,
  expandCardCopies,
  getQrPrintLayout,
  type QrPerPage,
  type QrPrintLayoutSpec,
} from "@/lib/qr/print-layouts";
import type { PrintableQrCard, PrintSheetOptions } from "@/lib/qr/standee";
import {
  DEFAULT_STANDEE_THEME,
  getStandeeTheme,
  type QrCardStyle,
  type StandeeTheme,
} from "@/lib/qr/themes";

const A4_WIDTH_PX = 1654; // 210mm @ 200 DPI
const A4_HEIGHT_PX = 2339; // 297mm @ 200 DPI
const A4_MARGIN_PX = 64; // ~8mm safe margin

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load QR image."));
    img.src = src;
  });
}

function safeSlug(text: string): string {
  let slug = text.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  while (slug.startsWith("-")) slug = slug.slice(1);
  while (slug.endsWith("-")) slug = slug.slice(0, -1);
  return slug || "qr-sheet";
}

function drawPlainCell(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  card: PrintableQrCard,
  rect: { x: number; y: number; w: number; h: number },
  showVenueName: boolean,
): void {
  const { x, y, w, h } = rect;
  const r = Math.min(20, w * 0.04);

  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#cbd5e1";
  ctx.stroke();

  const cx = x + w / 2;
  const pad = Math.round(Math.min(w, h) * 0.07);
  const topBand = showVenueName ? Math.round(h * 0.11) : Math.round(h * 0.03);
  const bottomBand = Math.round(h * 0.2);

  if (showVenueName) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#475569";
    ctx.font = `700 ${Math.max(14, Math.round(w * 0.045))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.fillText(fitText(ctx, card.businessName, w - pad * 2), cx, y + pad + Math.round(topBand * 0.52));
  }

  const maxQrW = w - pad * 2.2;
  const maxQrH = h - pad * 2 - topBand - bottomBand;
  const qrSize = Math.max(80, Math.min(maxQrW, maxQrH));
  const qrX = cx - qrSize / 2;
  const qrY = y + pad + topBand + Math.round((maxQrH - qrSize) / 2);
  ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

  const labelY = qrY + qrSize + Math.round(bottomBand * 0.48);
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 ${Math.max(16, Math.round(w * 0.075))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillText(fitText(ctx, card.label, w - pad * 1.6), cx, labelY);

  const subText = card.subtitle || card.tagline;
  ctx.fillStyle = "#64748b";
  ctx.font = `600 ${Math.max(11, Math.round(w * 0.038))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillText(fitText(ctx, subText.toUpperCase(), w - pad * 1.6), cx, labelY + Math.max(16, Math.round(w * 0.055)));
}

function drawCellBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const len = Math.max(14, Math.round(size * 0.14));
  const r = Math.max(6, Math.round(size * 0.05));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, Math.round(size * 0.018));
  ctx.lineCap = "round";

  const drawCorner = (
    sx: number, sy: number,
    c1x: number, c1y: number,
    cx: number, cy: number,
    c2x: number, c2y: number,
    ex: number, ey: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(c1x, c1y);
    ctx.quadraticCurveTo(cx, cy, c2x, c2y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  };

  drawCorner(x, y + len, x, y + r, x, y, x + r, y, x + len, y);
  drawCorner(x + size - len, y, x + size - r, y, x + size, y, x + size, y + r, x + size, y + len);
  drawCorner(x, y + size - len, x, y + size - r, x, y + size, x + r, y + size, x + len, y + size);
  drawCorner(x + size - len, y + size, x + size - r, y + size, x + size, y + size, x + size, y + size - r, x + size, y + size - len);
  ctx.restore();
}

function drawThemedCell(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  card: PrintableQrCard,
  rect: { x: number; y: number; w: number; h: number },
  theme: StandeeTheme,
  showVenueName: boolean,
  perPage: QrPerPage,
): void {
  const { x, y, w, h } = rect;
  const r = Math.min(28, w * 0.055);
  const cx = x + w / 2;
  const pad = Math.round(Math.min(w, h) * 0.055);

  // Card background gradient
  drawRoundedRect(ctx, x, y, w, h, r);
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, theme.cardBgStart);
  bg.addColorStop(1, theme.cardBgEnd);
  ctx.fillStyle = bg;
  ctx.fill();

  // Clip header band cleanly
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  let topContentBottom = y + pad;
  if (showVenueName) {
    const headerH = Math.round(h * 0.19);
    if (theme.isDark) {
      const glow = ctx.createRadialGradient(cx, y + headerH * 0.5, 10, cx, y + headerH * 0.5, w * 0.72);
      glow.addColorStop(0, theme.accentSoft);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x, y, w, headerH * 1.7);
    } else {
      const hGrad = ctx.createLinearGradient(x, y, x + w, y + headerH);
      hGrad.addColorStop(0, theme.headerStart);
      hGrad.addColorStop(1, theme.headerEnd);
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + headerH - Math.round(h * 0.02));
      ctx.quadraticCurveTo(cx, y + headerH + Math.round(h * 0.025), x, y + headerH - Math.round(h * 0.02));
      ctx.closePath();
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.fillStyle = theme.isDark ? theme.accent : "rgba(255,255,255,0.88)";
    ctx.font = `800 ${Math.max(8, Math.round(w * 0.026))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.fillText("WELCOME TO", cx, y + Math.round(headerH * 0.34));

    ctx.fillStyle = theme.brandText;
    ctx.font = `800 ${Math.max(14, Math.round(w * 0.068))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.fillText(fitText(ctx, card.businessName, w - pad * 2), cx, y + Math.round(headerH * 0.7));
    topContentBottom = y + headerH + (theme.isDark ? Math.round(h * 0.01) : -Math.round(h * 0.022));
  }
  ctx.restore();

  // Outer frame border + luxury inner hairline frame on dark themes
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.lineWidth = theme.id === "royal" ? 4 : 3;
  ctx.strokeStyle = theme.cardBorder;
  ctx.stroke();

  if (theme.isDark) {
    const inset = Math.max(8, Math.round(w * 0.032));
    drawRoundedRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(8, r - inset * 0.6));
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = theme.innerBorder;
    ctx.stroke();
  }

  // Action tagline pill
  const pillH = Math.max(20, Math.round(h * 0.052));
  const pillFont = Math.max(9, Math.round(w * 0.03));
  ctx.font = `800 ${pillFont}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  const pillText = card.tagline.toUpperCase();
  const pillW = Math.min(w - pad * 2, ctx.measureText(pillText).width + pillH * 1.3);
  drawRoundedRect(ctx, cx - pillW / 2, topContentBottom, pillW, pillH, pillH / 2);
  ctx.fillStyle = theme.isDark ? theme.accentSoft : "#ffffff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.isDark ? theme.accentBorder : theme.cardBorder;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = theme.isDark ? theme.pillText : theme.accent;
  ctx.fillText(pillText, cx, topContentBottom + pillH * 0.68);

  // Floating white QR pedestal + colored L-brackets
  const bottomArea = Math.round(h * (perPage <= 6 ? 0.22 : 0.17));
  const availTop = topContentBottom + pillH + Math.round(h * 0.035);
  const availH = y + h - bottomArea - availTop;
  const availW = w - pad * 2.6;
  const qrBoxSize = Math.max(84, Math.min(availW, availH));
  const qrBoxX = cx - qrBoxSize / 2;
  const qrBoxY = availTop + Math.round((availH - qrBoxSize) / 2);

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, Math.min(20, qrBoxSize * 0.07));
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
  ctx.stroke();

  const innerPad = Math.round(qrBoxSize * 0.07);
  ctx.drawImage(img, qrBoxX + innerPad, qrBoxY + innerPad, qrBoxSize - innerPad * 2, qrBoxSize - innerPad * 2);

  const bPad = Math.max(6, Math.round(qrBoxSize * 0.035));
  drawCellBrackets(ctx, qrBoxX - bPad, qrBoxY - bPad, qrBoxSize + bPad * 2, theme.bracket);

  // Label
  const labelY = qrBoxY + qrBoxSize + Math.round(bottomArea * (perPage <= 6 ? 0.34 : 0.5));
  ctx.fillStyle = theme.labelText;
  ctx.font = `800 ${Math.max(15, Math.round(w * 0.075))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillText(fitText(ctx, card.label, w - pad * 1.6), cx, labelY);

  if (card.subtitle) {
    ctx.fillStyle = theme.subText;
    ctx.font = `600 ${Math.max(10, Math.round(w * 0.033))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.fillText(fitText(ctx, card.subtitle, w - pad * 1.6), cx, labelY + Math.max(14, Math.round(w * 0.048)));
  }

  // Divider + Powered by on 1..9 per page
  if (perPage <= 9) {
    const divY = y + h - Math.round(h * 0.075);
    ctx.fillStyle = theme.divider;
    ctx.fillRect(cx - w * 0.3, divY, w * 0.6, 1.5);
    ctx.fillStyle = theme.footerText;
    ctx.font = `700 ${Math.max(8, Math.round(w * 0.025))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.fillText("POWERED BY SNAPTECH DIGITAL", cx, divY + Math.max(13, Math.round(w * 0.04)));
  }
}

function drawCutGuide(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
): void {
  ctx.save();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(rect.x - 8, rect.y - 8, rect.w + 16, rect.h + 16);
  ctx.restore();
}

function computeCellRect(
  layout: QrPrintLayoutSpec,
  index: number,
): { x: number; y: number; w: number; h: number } {
  const gapPx = Math.round(layout.gapMm * 7.8);
  const availW = A4_WIDTH_PX - A4_MARGIN_PX * 2 - gapPx * (layout.cols - 1);
  const availH = A4_HEIGHT_PX - A4_MARGIN_PX * 2 - gapPx * (layout.rows - 1);
  const w = Math.floor(availW / layout.cols);
  const h = Math.floor(availH / layout.rows);
  const col = index % layout.cols;
  const row = Math.floor(index / layout.cols);
  return {
    x: A4_MARGIN_PX + col * (w + gapPx),
    y: A4_MARGIN_PX + row * (h + gapPx),
    w,
    h,
  };
}

/**
 * Generates crisp 200-DPI A4 sheet PNG file(s) directly in the browser.
 * Works reliably on Android, iOS, and Desktop — zero pop-ups or blob tab print issues.
 */
export async function downloadPrintSheetPng(
  cards: readonly PrintableQrCard[],
  style: QrCardStyle = DEFAULT_STANDEE_THEME,
  options: PrintSheetOptions = {},
): Promise<number> {
  if (cards.length === 0) return 0;

  const perPage: QrPerPage = options.perPage ?? (cards.length === 1 ? 1 : DEFAULT_QR_PER_PAGE);
  const showCutGuides = options.showCutGuides ?? perPage >= 4;
  const showVenueName = options.showVenueName ?? true;
  const copiesPerQr = options.copiesPerQr ?? 1;
  const layout = getQrPrintLayout(perPage);
  const expanded = expandCardCopies(cards, copiesPerQr);
  const pages = chunkPrintableCards(expanded, perPage);
  const isPlain = style === "plain";
  const theme = getStandeeTheme(isPlain ? DEFAULT_STANDEE_THEME : style);

  const uniqueImgs = new Map<string, HTMLImageElement>();
  for (const card of cards) {
    if (!uniqueImgs.has(card.pngDataUrl)) {
      uniqueImgs.set(card.pngDataUrl, await loadImage(card.pngDataUrl));
    }
  }

  const baseName = safeSlug(cards[0].businessName);

  for (let p = 0; p < pages.length; p += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = A4_WIDTH_PX;
    canvas.height = A4_HEIGHT_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable in this browser.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);

    const pageCards = pages[p];
    for (let i = 0; i < pageCards.length; i += 1) {
      const card = pageCards[i];
      const img = uniqueImgs.get(card.pngDataUrl);
      if (!img) continue;
      const rect = computeCellRect(layout, i);
      if (isPlain) {
        drawPlainCell(ctx, img, card, rect, showVenueName);
      } else {
        drawThemedCell(ctx, img, card, rect, theme, showVenueName, perPage);
      }
      if (showCutGuides) {
        drawCutGuide(ctx, rect);
      }
    }

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    const pageSuffix = pages.length > 1 ? `-p${p + 1}` : "";
    link.download = `${baseName}-a4-${perPage}up-${style}${pageSuffix}.png`;
    link.click();
  }

  return pages.length;
}
