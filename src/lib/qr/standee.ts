import { APP_CONFIG } from "@/config/app";
import type { QrArtifactView } from "@/components/dashboard/qr-shared";
import {
  DEFAULT_QR_PER_PAGE,
  chunkPrintableCards,
  expandCardCopies,
  getQrPrintLayout,
  type QrPerPage,
  type QrPrintLayoutSpec,
} from "@/lib/qr/print-layouts";
import {
  DEFAULT_STANDEE_THEME,
  getStandeeTheme,
  type QrCardStyle,
  type StandeeTheme,
  type StandeeThemeId,
} from "@/lib/qr/themes";

export interface PrintableQrCard {
  label: string;
  tagline: string;
  pngDataUrl: string;
  businessName: string;
  subtitle?: string;
  stepsHint: string;
  isWifi?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function safeFileSlug(label: string): string {
  let slug = label.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  while (slug.startsWith("-")) slug = slug.slice(1);
  while (slug.endsWith("-")) slug = slug.slice(0, -1);
  return slug || "qr-card";
}

export function drawRoundedRect(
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

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load QR image."));
    img.src = src;
  });
}

export function fitText(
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

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - size, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  scale = 1,
): void {
  const len = Math.max(12, Math.round(56 * scale));
  const r = Math.max(5, Math.round(24 * scale));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, Math.round(10 * scale));
  ctx.lineCap = "round";

  const corners: Array<Array<[number, number]>> = [
    [[x, y + len], [x, y + r], [x, y], [x + r, y], [x + len, y]],
    [[x + size - len, y], [x + size - r, y], [x + size, y], [x + size, y + r], [x + size, y + len]],
    [[x, y + size - len], [x, y + size - r], [x, y + size], [x + r, y + size], [x + len, y + size]],
    [[x + size - len, y + size], [x + size - r, y + size], [x + size, y + size], [x + size, y + size - r], [x + size, y + size - len]],
  ];

  for (const c of corners) {
    ctx.beginPath();
    ctx.moveTo(c[0][0], c[0][1]);
    ctx.lineTo(c[1][0], c[1][1]);
    ctx.quadraticCurveTo(c[2][0], c[2][1], c[3][0], c[3][1]);
    ctx.lineTo(c[4][0], c[4][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCardShell(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: StandeeTheme,
): void {
  const pad = 44;
  const cw = width - pad * 2;
  const ch = height - pad * 2;

  ctx.fillStyle = theme.outerBg;
  ctx.fillRect(0, 0, width, height);

  // Soft outer shadow
  ctx.save();
  ctx.shadowColor = "rgba(11, 21, 38, 0.22)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, pad, pad, cw, ch, 56);
  const bgGrad = ctx.createLinearGradient(0, pad, 0, pad + ch);
  bgGrad.addColorStop(0, theme.cardBgStart);
  bgGrad.addColorStop(1, theme.cardBgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.restore();

  // Clip interior decorations cleanly to rounded card
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cw, ch, 56);
  ctx.clip();

  if (theme.isDark) {
    // Ambient top glow for luxury dark standees
    const glow = ctx.createRadialGradient(width / 2, 240, 40, width / 2, 240, 520);
    glow.addColorStop(0, theme.accentSoft);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(pad, pad, cw, 700);
  } else {
    // Curved gradient arch header for crisp light standees
    const hGrad = ctx.createLinearGradient(pad, pad, pad + cw, pad + 300);
    hGrad.addColorStop(0, theme.headerStart);
    hGrad.addColorStop(1, theme.headerEnd);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad + cw, pad);
    ctx.lineTo(pad + cw, 272);
    ctx.quadraticCurveTo(width / 2, 344, pad, 272);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer frame border
  drawRoundedRect(ctx, pad, pad, cw, ch, 56);
  ctx.lineWidth = theme.id === "royal" ? 6 : 4;
  ctx.strokeStyle = theme.cardBorder;
  ctx.stroke();

  // Inner ornamental hairline frame (luxury feel on dark themes)
  if (theme.isDark) {
    drawRoundedRect(ctx, pad + 26, pad + 26, cw - 52, ch - 52, 38);
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.innerBorder;
    ctx.stroke();
    drawDiamond(ctx, pad + 62, pad + 62, 8, theme.accent);
    drawDiamond(ctx, width - pad - 62, pad + 62, 8, theme.accent);
    drawDiamond(ctx, pad + 62, height - pad - 62, 8, theme.accent);
    drawDiamond(ctx, width - pad - 62, height - pad - 62, 8, theme.accent);
  }
}

function drawStepPills(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  theme: StandeeTheme,
  isWifi: boolean,
): void {
  const steps = isWifi
    ? ["Open Camera", "Scan QR", "Tap to Join"]
    : ["Open Camera", "Scan QR", "Browse & Order"];
  const gap = 22;
  const pillW = 264;
  const pillH = 66;
  const totalW = steps.length * pillW + (steps.length - 1) * gap;
  let sx = (width - totalW) / 2;

  for (let i = 0; i < steps.length; i += 1) {
    drawRoundedRect(ctx, sx, y, pillW, pillH, 33);
    ctx.fillStyle = theme.stepBg;
    ctx.fill();

    // Number circle
    ctx.beginPath();
    ctx.arc(sx + 34, y + pillH / 2, 19, 0, Math.PI * 2);
    ctx.fillStyle = theme.stepNumBg;
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = theme.stepNumText;
    ctx.font = "800 22px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(String(i + 1), sx + 34, y + pillH / 2 + 8);

    ctx.textAlign = "left";
    ctx.fillStyle = theme.stepText;
    ctx.font = "700 23px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(steps[i], sx + 66, y + pillH / 2 + 8);

    sx += pillW + gap;
  }
  ctx.textAlign = "center";
}

/**
 * Generates a print-shop-ready 1080×1440 designer standee poster PNG
 * using any of the 4 luxury themes (Midnight, Apple Blue, Royal Gold, Sunset Bistro).
 */
export async function downloadStandeePosterPng(
  artifact: QrArtifactView,
  tagline: string,
  businessName?: string | null,
  themeId: StandeeThemeId = DEFAULT_STANDEE_THEME,
): Promise<void> {
  const theme = getStandeeTheme(themeId);
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is unavailable in this browser.");
  }

  drawCardShell(ctx, width, height, theme);

  const brandTitle = (businessName || APP_CONFIG.brand).trim();
  ctx.textAlign = "center";

  // Small top eyebrow tag
  ctx.fillStyle = theme.isDark ? theme.accent : "rgba(255,255,255,0.86)";
  ctx.font = "800 20px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("WELCOME TO", width / 2, 134);

  // Venue Brand Title
  ctx.fillStyle = theme.brandText;
  ctx.font = "800 54px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fitText(ctx, brandTitle, width - 220), width / 2, 200);

  // Action badge pill
  const pillText = tagline.toUpperCase();
  ctx.font = "800 28px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const pillW = Math.min(width - 260, ctx.measureText(pillText).width + 96);
  const pillX = (width - pillW) / 2;
  const pillY = theme.isDark ? 242 : 262;
  drawRoundedRect(ctx, pillX, pillY, pillW, 66, 33);
  ctx.fillStyle = theme.isDark ? theme.accentSoft : "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.isDark ? theme.accentBorder : theme.cardBorder;
  ctx.stroke();
  ctx.fillStyle = theme.isDark ? theme.pillText : theme.accent;
  ctx.fillText(pillText, width / 2, pillY + 43);

  // Elevated pure-white QR pedestal (guaranteed fast camera scanning on dark & light cards)
  const qrFrameSize = 620;
  const qrFrameX = (width - qrFrameSize) / 2;
  const qrFrameY = 368;
  ctx.save();
  ctx.shadowColor = theme.isDark ? "rgba(0, 0, 0, 0.42)" : "rgba(11, 21, 38, 0.14)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, qrFrameX, qrFrameY, qrFrameSize, qrFrameSize, 42);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  const qrImg = await loadImage(artifact.pngDataUrl);
  const qrPad = 42;
  ctx.drawImage(
    qrImg,
    qrFrameX + qrPad,
    qrFrameY + qrPad,
    qrFrameSize - qrPad * 2,
    qrFrameSize - qrPad * 2,
  );

  // Camera viewfinder L-corner brackets framing the QR
  drawCornerBrackets(ctx, qrFrameX - 18, qrFrameY - 18, qrFrameSize + 36, theme.bracket);

  // Table / Room Label
  ctx.fillStyle = theme.labelText;
  ctx.font = "800 64px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fitText(ctx, artifact.label, width - 200), width / 2, 1106);

  // Optional Wi-Fi subtitle
  let stepsY = 1168;
  const isWifi = artifact.payloadKind === "wifi" && Boolean(artifact.wifiDetails);
  if (isWifi && artifact.wifiDetails) {
    ctx.fillStyle = theme.subText;
    ctx.font = "700 28px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(
      fitText(ctx, `Network: ${artifact.wifiDetails.ssid}`, width - 200),
      width / 2,
      1156,
    );
    if (artifact.wifiDetails.password) {
      ctx.fillStyle = theme.footerText;
      ctx.font = "600 24px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText(
        fitText(ctx, `Password: ${artifact.wifiDetails.password}`, width - 200),
        width / 2,
        1192,
      );
      stepsY = 1222;
    } else {
      stepsY = 1196;
    }
  }

  // Numbered 3-step guest guide pills
  drawStepPills(ctx, width, stepsY, theme, isWifi);

  // Clean hairline divider & Powered by footer
  ctx.fillStyle = theme.divider;
  ctx.fillRect(190, 1298, width - 380, 2);
  ctx.fillStyle = theme.footerText;
  ctx.font = "700 21px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`POWERED BY  ${APP_CONFIG.brand.toUpperCase()}`, width / 2, 1344);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${safeFileSlug(artifact.label)}-${theme.id}-poster.png`;
  link.click();
}

/**
 * Generates a crisp, ink-saving plain white QR label PNG (zero theme/gradients)
 * with bold label underneath — ideal for stickers, thermal printers & Canva.
 */
export async function downloadPlainQrLabelPng(
  artifact: QrArtifactView,
  businessName?: string | null,
  showVenueName = true,
): Promise<void> {
  const width = 800;
  const height = 980;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is unavailable in this browser.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#d1d5db";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 24, 24, width - 48, height - 48, 32);
  ctx.stroke();

  ctx.textAlign = "center";
  if (showVenueName && businessName?.trim()) {
    ctx.fillStyle = "#4b5563";
    ctx.font = "700 28px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(fitText(ctx, businessName.trim(), width - 120), width / 2, 102);
  }

  const qrImg = await loadImage(artifact.pngDataUrl);
  const qrSize = 610;
  const qrX = (width - qrSize) / 2;
  const qrY = showVenueName && businessName?.trim() ? 132 : 96;
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = "#111827";
  ctx.font = "800 54px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fitText(ctx, artifact.label, width - 110), width / 2, qrY + qrSize + 84);

  const isWifi = artifact.payloadKind === "wifi" && Boolean(artifact.wifiDetails);
  if (isWifi && artifact.wifiDetails) {
    ctx.fillStyle = "#4b5563";
    ctx.font = "600 26px system-ui, -apple-system, 'Segoe UI', sans-serif";
    const info = artifact.wifiDetails.password
      ? `Wi-Fi: ${artifact.wifiDetails.ssid} · Pass: ${artifact.wifiDetails.password}`
      : `Wi-Fi: ${artifact.wifiDetails.ssid} (Open)`;
    ctx.fillText(fitText(ctx, info, width - 110), width / 2, qrY + qrSize + 132);
  } else {
    ctx.fillStyle = "#6b7280";
    ctx.font = "600 24px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText("Scan with phone camera", width / 2, qrY + qrSize + 132);
  }

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${safeFileSlug(artifact.label)}-plain-qr.png`;
  link.click();
}

export function buildPrintableCard(
  artifact: QrArtifactView,
  tagline: string,
  businessName?: string | null,
): PrintableQrCard {
  const isWifi = artifact.payloadKind === "wifi" && Boolean(artifact.wifiDetails);
  let subtitle: string | undefined;
  if (isWifi && artifact.wifiDetails) {
    subtitle = artifact.wifiDetails.password
      ? `Network: ${artifact.wifiDetails.ssid} · Pass: ${artifact.wifiDetails.password}`
      : `Network: ${artifact.wifiDetails.ssid} (Open)`;
  }

  return {
    label: artifact.label,
    tagline,
    pngDataUrl: artifact.pngDataUrl,
    businessName: (businessName || APP_CONFIG.brand).trim(),
    subtitle,
    stepsHint: isWifi
      ? "Open camera · Scan QR · Tap to join Wi-Fi"
      : "Open camera · Scan QR · Browse & order",
    isWifi,
  };
}

export interface PrintSheetOptions {
  perPage?: QrPerPage;
  showCutGuides?: boolean;
  showVenueName?: boolean;
  copiesPerQr?: number;
}

function buildPrintCardSteps(isWifi: boolean): string {
  const labels = isWifi
    ? ["Camera", "Scan", "Join"]
    : ["Camera", "Scan", "Order"];
  return labels
    .map((label, i) => `<span class="step"><b>${i + 1}</b>${escapeHtml(label)}</span>`)
    .join("");
}

function buildBasePrintCss(layout: QrPrintLayoutSpec, showCutGuides: boolean): string {
  const cutRule = showCutGuides
    ? "outline: 0.35mm dashed #94a3b8; outline-offset: 1mm;"
    : "";
  return `
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; background: #f1f5f9; }
    .toolbar { position: sticky; top: 0; z-index: 50; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; background: #0f172a; color: #fff; padding: 12px 16px; font-size: 14px; }
    .toolbar strong { font-weight: 700; display: block; }
    .toolbar span { color: #cbd5e1; font-size: 12px; }
    .print-btn { border: 0; border-radius: 10px; background: #0071e3; color: #fff; font-weight: 700; font-size: 13px; padding: 10px 16px; cursor: pointer; }
    .print-btn:hover { background: #005ec4; }
    .page { width: 100%; max-width: 194mm; margin: 12px auto; background: #fff; padding: 4mm; box-shadow: 0 4px 18px rgba(15,23,42,0.08); page-break-after: always; break-after: page; }
    .page:last-of-type { page-break-after: auto; break-after: auto; }
    .grid { display: grid; grid-template-columns: repeat(${layout.cols}, 1fr); gap: ${layout.gapMm}mm; align-items: stretch; justify-items: center; }
    .cell { width: 100%; display: flex; align-items: stretch; justify-content: center; ${cutRule} border-radius: 4mm; }
    .qr-box img { display: block; width: ${layout.qrMm}mm; height: ${layout.qrMm}mm; max-width: 100%; object-fit: contain; margin: 0 auto; }
    .label { margin: 1.4mm 2mm 0; font-size: ${layout.labelPt}pt; font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; word-break: break-word; }
    .sub { margin: 0.8mm 2mm 0; font-size: ${layout.subPt}pt; font-weight: 600; word-break: break-word; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .page { max-width: none; width: auto; margin: 0; padding: 0; box-shadow: none; }
    }
  `;
}

function buildPlainPrintCss(layout: QrPrintLayoutSpec): string {
  return `
    .card { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #ffffff; border: 0.35mm solid #cbd5e1; border-radius: 3mm; padding: ${layout.cardPadMm}mm; text-align: center; color: #0f172a; page-break-inside: avoid; break-inside: avoid; }
    .plain-brand { font-size: ${Math.max(6.5, layout.brandPt - 1.5)}pt; font-weight: 700; color: #475569; margin-bottom: 1.5mm; letter-spacing: 0.02em; }
    .plain-tag { margin-top: 1mm; font-size: ${Math.max(5.5, layout.subPt - 0.5)}pt; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; }
    .sub { color: #475569; }
  `;
}

const THEME_PRINT_METRICS = {
  regular: {
    qrBoxPad: "2.6mm",
    stagePad: "3mm",
    bracketSize: "5.8mm",
    bracketWeight: "0.9mm",
    heroBottomPad: "4.2mm",
    pillPad: "1.1mm 3.6mm",
    qrStageMargin: "0.8mm 0 1mm",
    qrBoxRadius: "3.2mm",
    stepsGap: "1.6mm",
    stepsMargin: "2mm 2mm 0",
    stepPad: "0.8mm 2.1mm",
    stepNumBox: "3.4mm",
    stepNumSize: "5pt",
    dividerMargin: "2.2mm auto 1.4mm",
    frameInset: "2mm",
  },
  compact: {
    qrBoxPad: "1.6mm",
    stagePad: "2mm",
    bracketSize: "4.2mm",
    bracketWeight: "0.9mm",
    heroBottomPad: "3mm",
    pillPad: "0.6mm 2.2mm",
    qrStageMargin: "0.8mm 0 1mm",
    qrBoxRadius: "2.2mm",
    stepsGap: "1mm",
    stepsMargin: "1.4mm 1.5mm 0",
    stepPad: "0.5mm 1.5mm",
    stepNumBox: "2.6mm",
    stepNumSize: "4pt",
    dividerMargin: "1.5mm auto 1mm",
    frameInset: "2mm",
  },
  mini: {
    qrBoxPad: "1.1mm",
    stagePad: "1.5mm",
    bracketSize: "3.2mm",
    bracketWeight: "0.65mm",
    heroBottomPad: "2.4mm",
    pillPad: "0.6mm 2.2mm",
    qrStageMargin: "0.4mm 0",
    qrBoxRadius: "2.2mm",
    stepsGap: "1mm",
    stepsMargin: "1.4mm 1.5mm 0",
    stepPad: "0.5mm 1.5mm",
    stepNumBox: "2.6mm",
    stepNumSize: "4pt",
    dividerMargin: "1.5mm auto 1mm",
    frameInset: "1.2mm",
  },
} as const;

function resolveThemePrintTier(perPage: QrPerPage) {
  if (perPage >= 9) return THEME_PRINT_METRICS.mini;
  if (perPage >= 6) return THEME_PRINT_METRICS.compact;
  return THEME_PRINT_METRICS.regular;
}

function buildThemePrintCss(theme: StandeeTheme, layout: QrPrintLayoutSpec): string {
  const m = resolveThemePrintTier(layout.perPage);
  const mini = layout.perPage >= 9;
  const heroBg = theme.isDark
    ? `radial-gradient(circle at 50% 0%, ${theme.accentSoft}, transparent 75%)`
    : `linear-gradient(135deg, ${theme.headerStart}, ${theme.headerEnd})`;
  const pillBg = theme.isDark ? theme.accentSoft : "#ffffff";
  const pillFg = theme.isDark ? theme.pillText : theme.accent;
  const pillBd = theme.isDark ? theme.accentBorder : theme.cardBorder;
  const eyebrowFg = theme.isDark ? theme.accent : "rgba(255,255,255,0.88)";
  let pillWrapMargin = mini ? "-1.8mm 0 1.2mm" : "-2.4mm 0 2mm";
  if (theme.isDark) pillWrapMargin = "1mm 0 1.2mm";
  const innerFrameDisplay = theme.isDark ? "block" : "none";
  const heroRadius = theme.isDark ? "0" : "0 0 50% 50% / 0 0 3.2mm 3.2mm";
  const brandSizePt = mini ? Math.max(8, layout.brandPt) : layout.brandPt;
  const pillSizePt = mini ? 5.2 : layout.pillPt;
  const shadowAlpha = theme.isDark ? "0.35" : "0.10";

  return `
    .card { position: relative; overflow: hidden; width: 100%; display: flex; flex-direction: column; align-items: center; background: linear-gradient(180deg, ${theme.cardBgStart} 0%, ${theme.cardBgEnd} 100%); border: 0.55mm solid ${theme.cardBorder}; border-radius: 4mm; padding-bottom: ${layout.cardPadMm}mm; text-align: center; color: ${theme.labelText}; page-break-inside: avoid; break-inside: avoid; }
    .inner-frame { display: ${innerFrameDisplay}; position: absolute; inset: ${m.frameInset}; border-radius: 2.8mm; border: 0.25mm solid ${theme.innerBorder}; pointer-events: none; z-index: 1; }
    .hero-band { position: relative; z-index: 2; width: 100%; padding: ${layout.heroPadMm}mm 2.5mm ${m.heroBottomPad}; background: ${heroBg}; border-radius: ${heroRadius}; }
    .eyebrow { font-size: ${Math.max(4.5, layout.eyebrowPt)}pt; font-weight: 800; letter-spacing: 0.18em; color: ${eyebrowFg}; margin-bottom: 0.6mm; }
    .brand { font-weight: 800; font-size: ${brandSizePt}pt; letter-spacing: -0.02em; color: ${theme.brandText}; line-height: 1.12; }
    .pill-wrap { margin: ${pillWrapMargin}; position: relative; z-index: 3; }
    .pill { display: inline-block; background: ${pillBg}; color: ${pillFg}; border: 0.35mm solid ${pillBd}; border-radius: 999px; font-weight: 800; font-size: ${pillSizePt}pt; letter-spacing: 0.1em; text-transform: uppercase; padding: ${m.pillPad}; }
    .qr-stage { position: relative; z-index: 2; display: inline-block; padding: ${m.stagePad}; margin: ${m.qrStageMargin}; }
    .b { position: absolute; width: ${m.bracketSize}; height: ${m.bracketSize}; border-color: ${theme.bracket}; border-style: solid; }
    .tl { top: 0; left: 0; border-width: ${m.bracketWeight} 0 0 ${m.bracketWeight}; border-top-left-radius: 2mm; }
    .tr { top: 0; right: 0; border-width: ${m.bracketWeight} ${m.bracketWeight} 0 0; border-top-right-radius: 2mm; }
    .bl { bottom: 0; left: 0; border-width: 0 0 ${m.bracketWeight} ${m.bracketWeight}; border-bottom-left-radius: 2mm; }
    .br { bottom: 0; right: 0; border-width: 0 ${m.bracketWeight} ${m.bracketWeight} 0; border-bottom-right-radius: 2mm; }
    .qr-box { background: #ffffff; border-radius: ${m.qrBoxRadius}; padding: ${m.qrBoxPad}; box-shadow: 0 1mm 3mm rgba(0,0,0,${shadowAlpha}); }
    .label { position: relative; z-index: 2; color: ${theme.labelText}; }
    .sub { position: relative; z-index: 2; color: ${theme.subText}; }
    .steps { position: relative; z-index: 2; display: flex; justify-content: center; gap: ${m.stepsGap}; margin: ${m.stepsMargin}; flex-wrap: wrap; }
    .step { display: inline-flex; align-items: center; gap: 0.9mm; background: ${theme.stepBg}; color: ${theme.stepText}; border-radius: 999px; font-size: ${Math.max(4.8, layout.footPt)}pt; font-weight: 700; padding: ${m.stepPad}; }
    .step b { display: inline-flex; align-items: center; justify-content: center; width: ${m.stepNumBox}; height: ${m.stepNumBox}; border-radius: 999px; background: ${theme.stepNumBg}; color: ${theme.stepNumText}; font-size: ${m.stepNumSize}; }
    .divider { position: relative; z-index: 2; width: 62%; height: 0.25mm; background: ${theme.divider}; margin: ${m.dividerMargin}; }
    .foot { position: relative; z-index: 2; margin: 0; font-size: ${Math.max(4.2, layout.footPt)}pt; letter-spacing: 0.12em; color: ${theme.footerText}; font-weight: 700; }
  `;
}

function renderCardHtml(
  card: PrintableQrCard,
  isPlain: boolean,
  layout: QrPrintLayoutSpec,
  showVenueName: boolean,
): string {
  const safeLabel = escapeHtml(card.label);
  const safeBrand = escapeHtml(card.businessName);
  const safeTagline = escapeHtml(card.tagline);
  const subtitleHtml = card.subtitle ? `<p class="sub">${escapeHtml(card.subtitle)}</p>` : "";

  if (isPlain) {
    const plainBrandHtml = showVenueName ? `<div class="plain-brand">${safeBrand}</div>` : "";
    const plainFooterHtml = subtitleHtml || `<p class="plain-tag">${safeTagline}</p>`;
    return `
      <div class="cell">
        <article class="card">
          ${plainBrandHtml}
          <div class="qr-box">
            <img src="${card.pngDataUrl}" alt="QR code for ${safeLabel}" />
          </div>
          <h2 class="label">${safeLabel}</h2>
          ${plainFooterHtml}
        </article>
      </div>`;
  }

  const eyebrowHtml = `<div class="eyebrow">WELCOME TO</div>`;
  const heroHtml = showVenueName
    ? `<div class="hero-band">${eyebrowHtml}<div class="brand">${safeBrand}</div></div>`
    : "";
  const stepsHtml =
    layout.perPage <= 6
      ? `<div class="steps">${buildPrintCardSteps(Boolean(card.isWifi))}</div>`
      : "";
  const dividerHtml = layout.perPage <= 9 ? `<div class="divider"></div>` : "";
  const footerHtml =
    layout.perPage <= 9
      ? `<p class="foot">POWERED BY ${escapeHtml(APP_CONFIG.brand.toUpperCase())}</p>`
      : "";

  return `
    <div class="cell">
      <article class="card">
        <div class="inner-frame"></div>
        ${heroHtml}
        <div class="pill-wrap"><div class="pill">${safeTagline}</div></div>
        <div class="qr-stage">
          <i class="b tl"></i><i class="b tr"></i><i class="b bl"></i><i class="b br"></i>
          <div class="qr-box">
            <img src="${card.pngDataUrl}" alt="QR code for ${safeLabel}" />
          </div>
        </div>
        <h2 class="label">${safeLabel}</h2>
        ${subtitleHtml}
        ${stepsHtml}
        ${dividerHtml}
        ${footerHtml}
      </article>
    </div>`;
}

function triggerIframePrint(html: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";

    const cleanup = () => {
      setTimeout(() => iframe.remove(), 1000);
    };

    iframe.onload = () => {
      const win = iframe.contentWindow;
      const doc = iframe.contentDocument ?? win?.document;
      if (!win || !doc) {
        cleanup();
        return;
      }
      const images = Array.from(doc.images);
      Promise.all(
        images.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              }),
        ),
      )
        .then(() => {
          win.focus();
          win.print();
          cleanup();
        })
        .catch(cleanup);
    };

    iframe.srcdoc = html;
    document.body.appendChild(iframe);
    return true;
  } catch {
    return false;
  }
}

/**
 * Prints a clean, paginated A4 sheet directly via a same-origin hidden iframe
 * (works on Android Chrome, iOS Safari, and Desktop with zero blob tab bugs).
 */
export function printStandeeCards(
  cards: readonly PrintableQrCard[],
  style: QrCardStyle = DEFAULT_STANDEE_THEME,
  options: PrintSheetOptions = {},
): boolean {
  if (cards.length === 0) return false;

  const perPage: QrPerPage = options.perPage ?? (cards.length === 1 ? 1 : DEFAULT_QR_PER_PAGE);
  const showCutGuides = options.showCutGuides ?? perPage >= 4;
  const showVenueName = options.showVenueName ?? true;
  const copiesPerQr = options.copiesPerQr ?? 1;
  const isPlain = style === "plain";
  const layout = getQrPrintLayout(perPage);
  const expanded = expandCardCopies(cards, copiesPerQr);
  const pages = chunkPrintableCards(expanded, perPage);

  const styleCss = isPlain
    ? buildPlainPrintCss(layout)
    : buildThemePrintCss(getStandeeTheme(style), layout);

  const pagesMarkup = pages
    .map(
      (pageCards) =>
        `<section class="page"><div class="grid">${pageCards
          .map((card) => renderCardHtml(card, isPlain, layout, showVenueName))
          .join("")}</div></section>`,
    )
    .join("");

  const styleName = isPlain ? "Plain (No Theme)" : getStandeeTheme(style).name;
  const pageWord = pages.length === 1 ? "page" : "pages";
  const cardWord = expanded.length === 1 ? "card" : "cards";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Print QR Sheet - ${escapeHtml(cards[0].businessName)}</title>
  <style>${buildBasePrintCss(layout, showCutGuides)}${styleCss}</style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>${expanded.length} QR ${cardWord} · ${pages.length} A4 ${pageWord}</strong>
      <span>${layout.label} (${layout.gridLabel}) · ${escapeHtml(styleName)}</span>
    </div>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  ${pagesMarkup}
</body>
</html>`;

  if (triggerIframePrint(html)) {
    return true;
  }

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const popup = globalThis.window?.open(blobUrl, "_blank", "width=960,height=1000");
  if (!popup) {
    URL.revokeObjectURL(blobUrl);
    return false;
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  return true;
}
