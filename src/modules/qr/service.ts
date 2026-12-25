import QRCode from "qrcode";
import { generateOpaqueQrToken, hashQrToken } from "@/lib/qr/token";

export const QR_RESOURCE_TYPES = [
  "table",
  "room",
  "reception",
  "counter",
  "menu",
  "wifi",
  "feedback",
  "custom",
] as const;

export type QrResourceType = (typeof QR_RESOURCE_TYPES)[number];

export interface GeneratedQrArtifact {
  tokenHash: string;
  scanUrl: string;
  svg: string;
  pngDataUrl: string;
  resourceType: QrResourceType;
  label: string;
}

export function buildCustomerQrUrl(baseUrl: string, opaqueToken: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/customer?token=${encodeURIComponent(opaqueToken)}`;
}

export async function generateSecureQrArtifact(params: {
  baseUrl: string;
  resourceType: QrResourceType;
  label: string;
}): Promise<GeneratedQrArtifact> {
  const opaqueToken = generateOpaqueQrToken(24);
  const tokenHash = hashQrToken(opaqueToken);
  const scanUrl = buildCustomerQrUrl(params.baseUrl, opaqueToken);

  const [svg, pngDataUrl] = await Promise.all([
    QRCode.toString(scanUrl, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
    QRCode.toDataURL(scanUrl, {
      errorCorrectionLevel: "M",
      width: 512,
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
  ]);

  return {
    tokenHash,
    scanUrl,
    svg,
    pngDataUrl,
    resourceType: params.resourceType,
    label: params.label,
  };
}
