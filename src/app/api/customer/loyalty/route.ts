import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import {
  DEFAULT_LOYALTY_CONFIG,
  computeLoyaltyProgress,
  normalizePhoneKey,
} from "@/modules/crm/loyalty";
import { parseGuestFromNotes } from "@/modules/crm/parse-guests";
import { resolveActiveQrByToken } from "@/modules/qr/lookup";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Loyalty tracking unavailable right now." } },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const rawToken = url.searchParams.get("token")?.trim() ?? "";
  const phoneKey = normalizePhoneKey(url.searchParams.get("phone"));

  if (rawToken.length < 10 || !phoneKey) {
    return NextResponse.json(
      { error: { code: "INVALID_QUERY", message: "Enter a valid 10-digit mobile number." } },
      { status: 400 },
    );
  }

  const { admin, qr } = await resolveActiveQrByToken(rawToken);
  if (!qr) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: "This QR code is inactive or invalid." } },
      { status: 404 },
    );
  }

  const [profileRes, ordersRes, redemptionsRes] = await Promise.all([
    admin
      .from("business_profiles")
      .select("loyalty_enabled, loyalty_target_orders, loyalty_reward_label")
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("orders")
      .select("status, customer_notes")
      .eq("organization_id", qr.organization_id)
      .neq("status", "cancelled")
      .ilike("customer_notes", `%${phoneKey.slice(-4)}%`)
      .limit(2000),
    admin
      .from("loyalty_redemptions")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", qr.organization_id)
      .eq("phone_key", phoneKey),
  ]);

  const enabled = Boolean(!profileRes.error && profileRes.data?.loyalty_enabled);
  if (!enabled) {
    return NextResponse.json({ enabled: false });
  }

  const targetOrders = Number(
    profileRes.data?.loyalty_target_orders ?? DEFAULT_LOYALTY_CONFIG.targetOrders,
  );
  const rewardLabel =
    profileRes.data?.loyalty_reward_label?.trim() || DEFAULT_LOYALTY_CONFIG.rewardLabel;

  // Match strictly on canonical 10-digit phone parsed from customer_notes (never expose names/notes)
  let count = 0;
  for (const row of ordersRes.data ?? []) {
    const parsed = parseGuestFromNotes(row.customer_notes);
    if (normalizePhoneKey(parsed.phone) === phoneKey) {
      count += 1;
    }
  }

  const redeemedCount = redemptionsRes.error ? 0 : (redemptionsRes.count ?? 0);

  return NextResponse.json({
    enabled: true,
    progress: computeLoyaltyProgress(count, targetOrders, rewardLabel, redeemedCount),
  });
}
