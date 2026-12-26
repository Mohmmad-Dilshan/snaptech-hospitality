import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { decryptQrToken } from "@/lib/qr/token";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  isMissingEncryptedColumn,
  serializeQrArtifact,
  wifiConfigSchema,
} from "@/modules/qr/schemas";
import {
  generateSecureQrArtifact,
  getQrEncryptionSecret,
  renderQrArtifactFromToken,
  resolveLiveBaseUrl,
  type QrResourceType,
} from "@/modules/qr/service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in to view QR codes." } },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  const fullQuery = await supabase
    .from("qr_codes")
    .select("id, label, resource_type, status, token_hash, encrypted_token")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (fullQuery.error && isMissingEncryptedColumn(fullQuery.error.message)) {
    const basicQuery = await supabase
      .from("qr_codes")
      .select("id, label, resource_type, status, token_hash")
      .eq("id", id)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle();

    if (!basicQuery.data) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "QR code not found." } },
        { status: 404 },
      );
    }

    return NextResponse.json({
      missingToken: true,
      migrationPending: true,
      qrMeta: {
        id: basicQuery.data.id,
        label: basicQuery.data.label,
        resourceType: basicQuery.data.resource_type,
        status: basicQuery.data.status,
      },
    });
  }

  const row = fullQuery.data;
  if (!row) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "QR code not found." } },
      { status: 404 },
    );
  }

  const secret = getQrEncryptionSecret();
  const decrypted =
    row.encrypted_token && secret ? decryptQrToken(row.encrypted_token, secret) : null;

  if (!decrypted) {
    return NextResponse.json({
      missingToken: true,
      migrationPending: false,
      qrMeta: {
        id: row.id,
        label: row.label,
        resourceType: row.resource_type,
        status: row.status,
      },
    });
  }

  const artifact = await renderQrArtifactFromToken({
    baseUrl: resolveLiveBaseUrl(request),
    resourceType: row.resource_type as QrResourceType,
    label: row.label,
    opaqueToken: decrypted,
  });

  return NextResponse.json({
    missingToken: false,
    qr: serializeQrArtifact(artifact, { id: row.id, status: row.status }),
  });
}

/**
 * Regenerates a fresh opaque QR token (or real Wi-Fi payload) in place for an
 * existing saved QR record (useful for legacy rows created before migration 0010
 * or replacing a lost printed card / rotated Wi-Fi password).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in to regenerate QR codes." } },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("qr_codes")
    .select("id, label, resource_type")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "QR code not found." } },
      { status: 404 },
    );
  }

  let wifiConfig: ReturnType<typeof wifiConfigSchema.parse> | undefined;
  if (existing.resource_type === "wifi") {
    let body: unknown = null;
    try {
      const text = await request.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: { code: "INVALID_JSON", message: "Invalid JSON payload." } },
        { status: 400 },
      );
    }

    const parsedWifi = wifiConfigSchema.safeParse(
      body && typeof body === "object" && "wifi" in body
        ? (body as { wifi: unknown }).wifi
        : body,
    );
    if (!parsedWifi.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message:
              parsedWifi.error.issues[0]?.message ??
              "Enter Wi-Fi network name (SSID) and password to regenerate this Wi-Fi QR.",
          },
        },
        { status: 400 },
      );
    }
    wifiConfig = parsedWifi.data;
  }

  const artifact = await generateSecureQrArtifact({
    baseUrl: resolveLiveBaseUrl(request),
    resourceType: existing.resource_type as QrResourceType,
    label: existing.label,
    wifi: wifiConfig,
  });

  let { error: updateErr } = await supabase
    .from("qr_codes")
    .update({
      token_hash: artifact.tokenHash,
      encrypted_token: artifact.encryptedToken ?? null,
      status: "active",
      revoked_at: null,
    })
    .eq("id", id)
    .eq("organization_id", ctx.organizationId);

  if (updateErr && isMissingEncryptedColumn(updateErr.message)) {
    const retry = await supabase
      .from("qr_codes")
      .update({
        token_hash: artifact.tokenHash,
        status: "active",
        revoked_at: null,
      })
      .eq("id", id)
      .eq("organization_id", ctx.organizationId);
    updateErr = retry.error;
  }

  if (updateErr) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: updateErr.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    missingToken: false,
    qr: serializeQrArtifact(artifact, { id: existing.id, status: "active" }),
  });
}
