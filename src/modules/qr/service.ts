import QRCode from "qrcode";
import { getPublicEnv, getServerEnv } from "@/config/env";
import {
  encryptQrToken,
  generateOpaqueQrToken,
  hashQrToken,
} from "@/lib/qr/token";

import {
  buildWifiQrPayload,
  isWifiQrPayload,
  parseWifiQrPayload,
  type WifiQrConfig,
} from "@/lib/qr/wifi";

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
  payloadKind: "url" | "wifi";
  wifiDetails?: Omit<WifiQrConfig, "password"> & { hasPassword: boolean; password?: string };
  svg: string;
  pngDataUrl: string;
  resourceType: QrResourceType;
  label: string;
  encryptedToken?: string;
}

export function getQrEncryptionSecret(): string | null {
  const env = getServerEnv();
  return env.QR_TOKEN_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || null;
}

export function resolveLiveBaseUrl(request: Request): string {
  const configured = getPublicEnv().NEXT_PUBLIC_APP_URL;
  const isLocalConfigured =
    configured.includes("localhost") || configured.includes("127.0.0.1");

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const requestOrigin = new URL(request.url).origin;
  if (isLocalConfigured && !requestOrigin.includes("localhost")) {
    return requestOrigin;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return configured;
}

export function buildCustomerQrUrl(baseUrl: string, opaqueToken: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/customer?token=${encodeURIComponent(opaqueToken)}`;
}

async function renderQrMatrix(content: string): Promise<{ svg: string; pngDataUrl: string }> {
  const [svg, pngDataUrl] = await Promise.all([
    QRCode.toString(content, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
    QRCode.toDataURL(content, {
      errorCorrectionLevel: "M",
      width: 1024,
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
  ]);
  return { svg, pngDataUrl };
}

export async function renderQrArtifactFromToken(params: {
  baseUrl: string;
  resourceType: QrResourceType;
  label: string;
  opaqueToken: string;
}): Promise<GeneratedQrArtifact> {
  const isWifi = isWifiQrPayload(params.opaqueToken);
  const parsedWifi = isWifi ? parseWifiQrPayload(params.opaqueToken) : null;
  const content = isWifi
    ? params.opaqueToken
    : buildCustomerQrUrl(params.baseUrl, params.opaqueToken);
  const tokenHash = hashQrToken(params.opaqueToken);
  const secret = getQrEncryptionSecret();
  const { svg, pngDataUrl } = await renderQrMatrix(content);

  return {
    tokenHash,
    scanUrl: content,
    payloadKind: isWifi ? "wifi" : "url",
    wifiDetails: parsedWifi
      ? {
          ssid: parsedWifi.ssid,
          security: parsedWifi.security,
          hidden: parsedWifi.hidden,
          hasPassword: Boolean(parsedWifi.password),
          password: parsedWifi.password,
        }
      : undefined,
    svg,
    pngDataUrl,
    resourceType: params.resourceType,
    label: params.label,
    encryptedToken: secret ? encryptQrToken(params.opaqueToken, secret) : undefined,
  };
}

export async function generateSecureQrArtifact(params: {
  baseUrl: string;
  resourceType: QrResourceType;
  label: string;
  wifi?: WifiQrConfig;
}): Promise<GeneratedQrArtifact> {
  const payload =
    params.resourceType === "wifi" && params.wifi
      ? buildWifiQrPayload(params.wifi)
      : generateOpaqueQrToken(24);
  return renderQrArtifactFromToken({
    baseUrl: params.baseUrl,
    resourceType: params.resourceType,
    label: params.label,
    opaqueToken: payload,
  });
}
