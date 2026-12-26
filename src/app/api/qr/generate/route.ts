import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicEnv } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  generateSecureQrArtifact,
  QR_RESOURCE_TYPES,
} from "@/modules/qr/service";

const generateQrRequestSchema = z.object({
  label: z.string().trim().min(1, "Label is required.").max(80),
  resourceType: z.enum(QR_RESOURCE_TYPES),
});

function resolveLiveBaseUrl(request: Request): string {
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

  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Please sign in and complete workspace onboarding to generate QR codes.",
        },
      },
      { status: 401 },
    );
  }

  const artifact = await generateSecureQrArtifact({
    baseUrl: resolveLiveBaseUrl(request),
    resourceType: parsed.data.resourceType,
    label: parsed.data.label,
  });

  const supabase = await createSupabaseServerClient();
  const { error: insertError } = await supabase.from("qr_codes").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    resource_type: parsed.data.resourceType,
    label: parsed.data.label,
    token_hash: artifact.tokenHash,
    status: "active",
    created_by: ctx.userId,
  });

  if (insertError) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: insertError.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    qr: artifact,
    persisted: true,
  });
}
