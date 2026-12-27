import { APP_CONFIG } from "@/config/app";
import type { QrArtifactView } from "@/components/dashboard/qr-shared";
import {
  DEFAULT_STANDEE_THEME,
  getStandeeTheme,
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

function safeFileSlug(label: string): string {
  let slug = label.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  while (slug.startsWith("-")) slug = slug.slice(1);
  while (slug.endsWith("-")) slug = slug.slice(0, -1);
  return slug || "qr-card";
}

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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load QR image."));
    img.src = src;
  });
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

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const len = 56;
  const r = 24;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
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

export function buildPrintableCard(
  artifact: QrArtifactView,
  tagline: string,
  businessName?: string | null,
): PrintableQrCard {
  const isWifi = artifact.payloadKind === "wifi" && Boolean(artifact.wifiDetails);
  let subtitle: string | undefined;
  if (isWifi && artifact.wifiDetails) {
    subtitle = artifact.wifiDetails.password
      ? `Network: ${artifact.wifiDetails.ssid} · Password: ${artifact.wifiDetails.password}`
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

function buildPrintCardSteps(isWifi: boolean): string {
  const labels = isWifi
    ? ["Camera", "Scan", "Join Wi-Fi"]
    : ["Camera", "Scan", "Order Live"];
  return labels
    .map(
      (label, i) =>
        `<span class="step"><b>${i + 1}</b>${escapeHtml(label)}</span>`,
    )
    .join("");
}

const PRINT_LAYOUT_KEYS = [
  "gridCols", "sheetPad", "heroPad", "eyebrowSize", "brandSize",
  "pillMarginB", "pillSize", "pillPad", "stagePad", "stageMarginB",
  "bracketSize", "qrPad", "qrSize", "labelSize", "subSize",
  "stepsMargin", "stepsGap", "stepSize", "stepPad", "stepNumBox",
  "stepNumSize", "divMarginX", "divMarginB", "footSize",
] as const;

type PrintLayoutKey = (typeof PRINT_LAYOUT_KEYS)[number];
type PrintLayout = Record<PrintLayoutKey, string>;

const SINGLE_VALS = [
  "1fr", "10mm 0", "12mm 10mm 10mm", "8pt", "22pt",
  "18px", "10pt", "5px 18px", "12px", "14px",
  "22px", "12px", "74mm", "24pt", "9.5pt",
  "10px 16px 14px", "8px", "8.5pt", "4px 10px", "16px",
  "7.5pt", "24mm", "8px", "7.5pt",
] as const;

const GRID_VALS = [
  "repeat(2, 1fr)", "0", "7mm 6mm 6mm", "6pt", "13pt",
  "10px", "7pt", "3px 12px", "7px", "8px",
  "14px", "6px", "44mm", "14pt", "7pt",
  "6px 8px 8px", "4px", "6pt", "2px 6px", "11px",
  "5.5pt", "14mm", "5px", "5.5pt",
] as const;

function resolvePrintLayout(isSingle: boolean): PrintLayout {
  const vals = isSingle ? SINGLE_VALS : GRID_VALS;
  return Object.fromEntries(PRINT_LAYOUT_KEYS.map((k, i) => [k, vals[i]])) as PrintLayout;
}

function buildPrintStyles(theme: StandeeTheme, isSingle: boolean): string {
  const m = resolvePrintLayout(isSingle);
  const heroBg = theme.isDark
    ? `radial-gradient(circle at 50% 0%, ${theme.accentSoft}, transparent 75%)`
    : `linear-gradient(135deg, ${theme.headerStart}, ${theme.headerEnd})`;
  const pillBg = theme.isDark ? theme.accentSoft : "#ffffff";
  const pillFg = theme.isDark ? theme.pillText : theme.accent;
  const pillBd = theme.isDark ? theme.accentBorder : theme.cardBorder;
  const eyebrowFg = theme.isDark ? theme.accent : "rgba(255,255,255,0.85)";
  const shadowAlpha = theme.isDark ? "0.38" : "0.10";

  return `
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .sheet { display: grid; grid-template-columns: ${m.gridCols}; gap: 9mm; align-items: start; justify-items: center; padding: ${m.sheetPad}; }
    .card { position: relative; overflow: hidden; width: 100%; background: linear-gradient(180deg, ${theme.cardBgStart} 0%, ${theme.cardBgEnd} 100%); border: 2.5px solid ${theme.cardBorder}; border-radius: 22px; text-align: center; page-break-inside: avoid; break-inside: avoid; color: ${theme.labelText}; }
    .card-single { max-width: 142mm; padding-bottom: 11mm; }
    .card-grid { padding-bottom: 6mm; }
    .inner-frame { display: ${theme.isDark ? "block" : "none"}; position: absolute; inset: 8px; border-radius: 16px; border: 1px solid ${theme.innerBorder}; pointer-events: none; }
    .hero-band { padding: ${m.heroPad}; background: ${heroBg}; border-radius: ${theme.isDark ? "0" : "0 0 50% 50% / 0 0 18px 18px"}; }
    .eyebrow { font-size: ${m.eyebrowSize}; font-weight: 800; letter-spacing: 0.2em; color: ${eyebrowFg}; margin-bottom: 4px; }
    .brand { font-weight: 800; font-size: ${m.brandSize}; letter-spacing: -0.02em; color: ${theme.brandText}; }
    .pill-wrap { margin-top: ${theme.isDark ? "0" : "-11px"}; margin-bottom: ${m.pillMarginB}; position: relative; z-index: 2; }
    .pill { display: inline-block; background: ${pillBg}; color: ${pillFg}; border: 1.5px solid ${pillBd}; border-radius: 999px; font-weight: 800; font-size: ${m.pillSize}; letter-spacing: 0.14em; text-transform: uppercase; padding: ${m.pillPad}; }
    .qr-stage { position: relative; display: inline-block; padding: ${m.stagePad}; margin-bottom: ${m.stageMarginB}; }
    .b { position: absolute; width: ${m.bracketSize}; height: ${m.bracketSize}; border-color: ${theme.bracket}; border-style: solid; }
    .tl { top: 0; left: 0; border-width: 3.5px 0 0 3.5px; border-top-left-radius: 10px; }
    .tr { top: 0; right: 0; border-width: 3.5px 3.5px 0 0; border-top-right-radius: 10px; }
    .bl { bottom: 0; left: 0; border-width: 0 0 3.5px 3.5px; border-bottom-left-radius: 10px; }
    .br { bottom: 0; right: 0; border-width: 0 3.5px 3.5px 0; border-bottom-right-radius: 10px; }
    .qr-box { background: #fff; border-radius: 14px; padding: ${m.qrPad}; box-shadow: 0 8px 24px rgba(0, 0, 0, ${shadowAlpha}); }
    .qr-box img { display: block; width: ${m.qrSize}; height: ${m.qrSize}; object-fit: contain; }
    .label { margin: 0 12px 4px; font-size: ${m.labelSize}; font-weight: 800; letter-spacing: -0.02em; color: ${theme.labelText}; }
    .sub { margin: 2px 12px 6px; font-size: ${m.subSize}; font-weight: 600; color: ${theme.subText}; word-break: break-word; }
    .steps { display: flex; justify-content: center; gap: ${m.stepsGap}; margin: ${m.stepsMargin}; flex-wrap: wrap; }
    .step { display: inline-flex; align-items: center; gap: 4px; background: ${theme.stepBg}; color: ${theme.stepText}; border-radius: 999px; font-size: ${m.stepSize}; font-weight: 700; padding: ${m.stepPad}; }
    .step b { display: inline-flex; align-items: center; justify-content: center; width: ${m.stepNumBox}; height: ${m.stepNumBox}; border-radius: 999px; background: ${theme.stepNumBg}; color: ${theme.stepNumText}; font-size: ${m.stepNumSize}; }
    .divider { height: 1px; background: ${theme.divider}; margin: 0 ${m.divMarginX} ${m.divMarginB}; }
    .foot { margin: 0; font-size: ${m.footSize}; letter-spacing: 0.14em; color: ${theme.footerText}; font-weight: 700; }
  `;
}

/**
 * Opens a clean, print-only A4 sheet (single standee or 2×2 grid with cut guides)
 * rendered in the selected luxury designer theme.
 */
export function printStandeeCards(
  cards: readonly PrintableQrCard[],
  themeId: StandeeThemeId = DEFAULT_STANDEE_THEME,
): boolean {
  if (cards.length === 0) return false;

  const theme = getStandeeTheme(themeId);
  const isSingle = cards.length === 1;
  const sizeClass = isSingle ? "card-single" : "card-grid";
  const cardMarkup = cards
    .map(
      (card) => `
        <article class="card ${sizeClass}">
          <div class="inner-frame"></div>
          <div class="hero-band">
            <div class="eyebrow">WELCOME TO</div>
            <div class="brand">${escapeHtml(card.businessName)}</div>
          </div>
          <div class="pill-wrap"><div class="pill">${escapeHtml(card.tagline)}</div></div>
          <div class="qr-stage">
            <i class="b tl"></i><i class="b tr"></i><i class="b bl"></i><i class="b br"></i>
            <div class="qr-box">
              <img src="${card.pngDataUrl}" alt="QR code for ${escapeHtml(card.label)}" />
            </div>
          </div>
          <h2 class="label">${escapeHtml(card.label)}</h2>
          ${card.subtitle ? `<p class="sub">${escapeHtml(card.subtitle)}</p>` : ""}
          <div class="steps">${buildPrintCardSteps(Boolean(card.isWifi))}</div>
          <div class="divider"></div>
          <p class="foot">POWERED BY ${escapeHtml(APP_CONFIG.brand.toUpperCase())}</p>
        </article>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Print QR Standees - ${escapeHtml(cards[0].businessName)}</title>
  <style>${buildPrintStyles(theme, isSingle)}</style>
</head>
<body>
  <main class="sheet">${cardMarkup}</main>
  <script>
    Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
      )
    ).then(() => {
      setTimeout(() => { window.print(); }, 180);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const popup = globalThis.window?.open(blobUrl, "_blank", "width=900,height=1000");
  if (!popup) {
    URL.revokeObjectURL(blobUrl);
    return false;
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  return true;
}
