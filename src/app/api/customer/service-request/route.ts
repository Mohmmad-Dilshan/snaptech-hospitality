import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";

const serviceRequestSchema = z.object({
  token: z.string().trim().min(10),
  requestType: z.enum(["waiter", "bill", "water"]),
  note: z.string().trim().max(160).optional(),
});

const REQUEST_LABEL: Record<"waiter" | "bill" | "water", string> = {
  waiter: "Call Waiter",
  bill: "Request Bill",
  water: "Water",
};

function isMissingTableError(message: string): boolean {
  return message.toLowerCase().includes("table_service_requests");
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Service alerts are temporarily unavailable." } },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = serviceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid service request." } },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(parsed.data.token);

  const { data: qr } = await admin
    .from("qr_codes")
    .select("id, organization_id, outlet_id, label, status")
    .eq("token_hash", tokenHash)
    .eq("status", "active")
    .maybeSingle();

  if (!qr) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: "This QR code is inactive or invalid." } },
      { status: 404 },
    );
  }

  const { error: insertErr } = await admin.from("table_service_requests").insert({
    organization_id: qr.organization_id,
    outlet_id: qr.outlet_id,
    qr_code_id: qr.id,
    source_label: qr.label,
    request_type: parsed.data.requestType,
    status: "open",
    note: parsed.data.note || null,
  });

  if (insertErr) {
    if (isMissingTableError(insertErr.message)) {
      return NextResponse.json(
        {
          error: {
            code: "MIGRATION_PENDING",
            message: "Quick table alerts are being activated — please wave to our staff directly.",
          },
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not send request. Please ask staff directly." } },
      { status: 500 },
    );
  }

  const noteText = parsed.data.note?.trim();
  const detailSuffix =
    parsed.data.requestType === "water" && noteText ? ` (${noteText})` : "";

  return NextResponse.json(
    {
      ok: true,
      message: `${REQUEST_LABEL[parsed.data.requestType]} request sent for ${qr.label}${detailSuffix}.`,
    },
    { status: 201 },
  );
}
