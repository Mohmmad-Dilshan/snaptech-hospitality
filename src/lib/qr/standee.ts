import { APP_CONFIG } from "@/config/app";
import type { QrArtifactView } from "@/components/dashboard/qr-shared";

export interface PrintableQrCard {
  label: string;
  tagline: string;
  pngDataUrl: string;
  businessName: string;
  subtitle?: string;
  stepsHint: string;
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

/**
 * Generates a high-resolution 1080×1440 (300-DPI-ready) printable poster PNG
 * complete with business name, action badge, QR quiet zone, table/room label,
 * and guest scanning guide.
 */
export async function downloadStandeePosterPng(
  artifact: QrArtifactView,
  tagline: string,
  businessName?: string | null,
): Promise<void> {
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is unavailable in this browser.");
  }

  // Soft studio backdrop
  ctx.fillStyle = "#f4f4f0";
  ctx.fillRect(0, 0, width, height);

  // Main printable card
  drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#e5e5ea";
  ctx.stroke();

  // Brand blue top bar inside card
  ctx.save();
  drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.clip();
  ctx.fillStyle = "#0071e3";
  ctx.fillRect(56, 56, width - 112, 26);
  ctx.restore();

  const brandTitle = (businessName || APP_CONFIG.brand).trim();
  ctx.textAlign = "center";
  ctx.fillStyle = "#1d1d1f";
  ctx.font = "800 44px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fitText(ctx, brandTitle, width - 200), width / 2, 168);

  // Action badge pill
  const pillText = tagline.toUpperCase();
  ctx.font = "800 28px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const pillW = Math.min(width - 240, ctx.measureText(pillText).width + 88);
  const pillX = (width - pillW) / 2;
  drawRoundedRect(ctx, pillX, 206, pillW, 64, 32);
  ctx.fillStyle = "#eef5ff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#bfd8fb";
  ctx.stroke();
  ctx.fillStyle = "#0071e3";
  ctx.fillText(pillText, width / 2, 248);

  // QR quiet zone frame
  const qrFrameSize = 680;
  const qrFrameX = (width - qrFrameSize) / 2;
  const qrFrameY = 316;
  drawRoundedRect(ctx, qrFrameX, qrFrameY, qrFrameSize, qrFrameSize, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#e5e5ea";
  ctx.stroke();

  const qrImg = await loadImage(artifact.pngDataUrl);
  const qrPad = 36;
  ctx.drawImage(
    qrImg,
    qrFrameX + qrPad,
    qrFrameY + qrPad,
    qrFrameSize - qrPad * 2,
    qrFrameSize - qrPad * 2,
  );

  // Table / Room label
  ctx.fillStyle = "#1d1d1f";
  ctx.font = "800 66px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fitText(ctx, artifact.label, width - 180), width / 2, 1102);

  // Optional Wi-Fi subtitle
  let guideY = 1188;
  if (artifact.payloadKind === "wifi" && artifact.wifiDetails) {
    ctx.fillStyle = "#0071e3";
    ctx.font = "700 32px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(
      fitText(ctx, `Network: ${artifact.wifiDetails.ssid}`, width - 180),
      width / 2,
      1162,
    );
    if (artifact.wifiDetails.password) {
      ctx.fillStyle = "#6e6e73";
      ctx.font = "600 26px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText(
        fitText(ctx, `Password: ${artifact.wifiDetails.password}`, width - 180),
        width / 2,
        1206,
      );
      guideY = 1266;
    } else {
      guideY = 1228;
    }
  }

  // Guide line
  ctx.fillStyle = "#6e6e73";
  ctx.font = "600 26px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const steps =
    artifact.payloadKind === "wifi"
      ? "Open phone camera  ·  Scan QR  ·  Tap to join Wi-Fi"
      : "Open phone camera  ·  Scan QR  ·  Browse menu & order";
  ctx.fillText(steps, width / 2, guideY);

  // Footer
  ctx.fillStyle = "#9a9a92";
  ctx.font = "600 22px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`Powered by ${APP_CONFIG.brand}`, width / 2, 1344);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${safeFileSlug(artifact.label)}-poster.png`;
  link.click();
}

export function buildPrintableCard(
  artifact: QrArtifactView,
  tagline: string,
  businessName?: string | null,
): PrintableQrCard {
  const isWifi = artifact.payloadKind === "wifi" && artifact.wifiDetails;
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
      : "Open camera · Scan QR · Browse menu & order",
  };
}

/**
 * Opens a dedicated print-only A4 sheet (single centered poster or 2×2 grid with
 * dashed cut lines) so browser printing never includes dashboard navigation or modals.
 */
export function printStandeeCards(cards: readonly PrintableQrCard[]): boolean {
  if (cards.length === 0) return false;

  const isSingle = cards.length === 1;
  const cardMarkup = cards
    .map(
      (card) => `
        <article class="card ${isSingle ? "card-single" : "card-grid"}">
          <div class="accent"></div>
          <div class="brand">${escapeHtml(card.businessName)}</div>
          <div class="pill">${escapeHtml(card.tagline)}</div>
          <div class="qr-box">
            <img src="${card.pngDataUrl}" alt="QR code for ${escapeHtml(card.label)}" />
          </div>
          <h2 class="label">${escapeHtml(card.label)}</h2>
          ${card.subtitle ? `<p class="sub">${escapeHtml(card.subtitle)}</p>` : ""}
          <p class="steps">${escapeHtml(card.stepsHint)}</p>
          <p class="foot">Powered by ${escapeHtml(APP_CONFIG.brand)}</p>
        </article>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Print QR Standees - ${escapeHtml(cards[0].businessName)}</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
      color: #1d1d1f;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      display: grid;
      grid-template-columns: ${isSingle ? "1fr" : "repeat(2, 1fr)"};
      gap: 10mm;
      align-items: start;
      justify-items: center;
      padding: ${isSingle ? "12mm 0" : "0"};
    }
    .card {
      position: relative;
      overflow: hidden;
      width: 100%;
      background: #ffffff;
      border: 1.5px dashed #c7c7cc;
      border-radius: 18px;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .card-single { max-width: 145mm; padding: 14mm 12mm 10mm; }
    .card-grid { padding: 9mm 7mm 7mm; }
    .accent {
      position: absolute;
      inset: 0 0 auto 0;
      height: ${isSingle ? "8px" : "6px"};
      background: #0071e3;
    }
    .brand {
      font-weight: 800;
      font-size: ${isSingle ? "20pt" : "13pt"};
      margin-bottom: 8px;
      letter-spacing: -0.02em;
    }
    .pill {
      display: inline-block;
      background: #eef5ff;
      color: #0071e3;
      border: 1px solid #bfd8fb;
      border-radius: 999px;
      font-weight: 800;
      font-size: ${isSingle ? "10pt" : "8pt"};
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 4px 14px;
      margin-bottom: 12px;
    }
    .qr-box {
      display: inline-block;
      border: 1.5px solid #e5e5ea;
      border-radius: 14px;
      padding: ${isSingle ? "12px" : "8px"};
      background: #ffffff;
      margin-bottom: 12px;
    }
    .qr-box img {
      display: block;
      width: ${isSingle ? "82mm" : "48mm"};
      height: ${isSingle ? "82mm" : "48mm"};
      object-fit: contain;
    }
    .label {
      margin: 0 0 4px;
      font-size: ${isSingle ? "24pt" : "15pt"};
      font-weight: 800;
    }
    .sub {
      margin: 4px 0 6px;
      font-size: ${isSingle ? "10pt" : "8pt"};
      font-weight: 600;
      color: #0071e3;
      word-break: break-word;
    }
    .steps {
      margin: 6px 0 10px;
      font-size: ${isSingle ? "10pt" : "8pt"};
      color: #6e6e73;
      font-weight: 500;
    }
    .foot {
      margin: 0;
      font-size: 7.5pt;
      color: #86868b;
      font-weight: 600;
    }
  </style>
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
