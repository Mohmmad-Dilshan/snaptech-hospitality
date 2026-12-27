import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  generateQrRequestSchema,
  isMissingEncryptedColumn,
  serializeQrArtifact,
} from "@/modules/qr/schemas";
import {
  generateSecureQrArtifact,
  resolveLiveBaseUrl,
} from "@/modules/qr/service";
import { checkOrgQuotaLimit } from "@/modules/subscriptions/plans";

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

  const quota = await checkOrgQuotaLimit(ctx.organizationId, "qr_codes");
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "PLAN_LIMIT_REACHED",
          message: quota.message ?? "Plan QR code limit reached.",
        },
      },
      { status: 403 },
    );
  }

  const artifact = await generateSecureQrArtifact({
    baseUrl: resolveLiveBaseUrl(request),
    resourceType: parsed.data.resourceType,
    label: parsed.data.label,
    wifi: parsed.data.resourceType === "wifi" ? parsed.data.wifi : undefined,
  });

  const supabase = await createSupabaseServerClient();
  const baseRow = {
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    resource_type: parsed.data.resourceType,
    label: parsed.data.label,
    token_hash: artifact.tokenHash,
    status: "active",
    created_by: ctx.userId,
  };

  let { error: insertError } = await supabase
    .from("qr_codes")
    .insert({ ...baseRow, encrypted_token: artifact.encryptedToken ?? null });

  if (insertError && isMissingEncryptedColumn(insertError.message)) {
    const retry = await supabase.from("qr_codes").insert(baseRow);
    insertError = retry.error;
  }

  if (insertError) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: insertError.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    qr: serializeQrArtifact(artifact),
    persisted: true,
  });
}
