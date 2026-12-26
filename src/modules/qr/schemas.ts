import { z } from "zod";
import { WIFI_SECURITY_MODES } from "@/lib/qr/wifi";
import { QR_RESOURCE_TYPES, type GeneratedQrArtifact } from "@/modules/qr/service";

export const wifiConfigSchema = z
  .object({
    ssid: z.string().trim().min(1, "Wi-Fi network name (SSID) is required.").max(64),
    security: z.enum(WIFI_SECURITY_MODES).default("WPA"),
    password: z.string().max(128).optional(),
    hidden: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.security !== "nopass" && (!data.password || data.password.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "Enter the Wi-Fi password, or choose Open (no password).",
      });
    }
  });

export const generateQrRequestSchema = z
  .object({
    label: z.string().trim().min(1, "Label is required.").max(80),
    resourceType: z.enum(QR_RESOURCE_TYPES),
    wifi: wifiConfigSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.resourceType === "wifi" && !data.wifi) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["wifi"],
        message: "Wi-Fi network name (SSID) and security details are required for Wi-Fi QRs.",
      });
    }
  });

export function isMissingEncryptedColumn(message: string): boolean {
  return message.toLowerCase().includes("encrypted_token");
}

export function serializeQrArtifact(
  artifact: GeneratedQrArtifact,
  extra?: { id?: string; status?: string },
) {
  return {
    ...(extra?.id ? { id: extra.id } : {}),
    ...(extra?.status ? { status: extra.status } : {}),
    tokenHash: artifact.tokenHash,
    scanUrl: artifact.scanUrl,
    payloadKind: artifact.payloadKind,
    wifiDetails: artifact.wifiDetails,
    svg: artifact.svg,
    pngDataUrl: artifact.pngDataUrl,
    resourceType: artifact.resourceType,
    label: artifact.label,
  };
}
