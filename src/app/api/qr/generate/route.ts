import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicEnv } from "@/config/env";
import {
  generateSecureQrArtifact,
  QR_RESOURCE_TYPES,
} from "@/modules/qr/service";

const generateQrRequestSchema = z.object({
  label: z.string().trim().min(1, "Label is required.").max(80),
  resourceType: z.enum(QR_RESOURCE_TYPES),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = generateQrRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid QR request.",
        },
      },
      { status: 400 },
    );
  }

  const env = getPublicEnv();
  const artifact = await generateSecureQrArtifact({
    baseUrl: env.NEXT_PUBLIC_APP_URL,
    resourceType: parsed.data.resourceType,
    label: parsed.data.label,
  });

  return NextResponse.json({
    qr: artifact,
    persisted: false,
  });
}
