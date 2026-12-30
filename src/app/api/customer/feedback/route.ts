import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/config/env";
import { resolveActiveQrByToken } from "@/modules/qr/lookup";
import { formatGoogleReviewComment } from "@/modules/reviews/templates";

const STANDALONE_RATE_LIMIT_PER_MIN = 10;

const feedbackSchema = z
  .object({
    token: z.string().trim().min(10),
    orderNumber: z
      .string()
      .trim()
      .regex(/^ORD-[A-Z0-9]{4,12}$/)
      .optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
    source: z.enum(["order", "google"]).default("order"),
  })
  .refine((val) => val.source === "google" || Boolean(val.orderNumber), {
    message: "Order number is required for order feedback.",
    path: ["orderNumber"],
  });

type AdminClient = NonNullable<
  Awaited<ReturnType<typeof resolveActiveQrByToken>>["admin"]
>;

async function saveOrderFeedback(args: {
  admin: AdminClient;
  organizationId: string;
  outletId: string;
  orderNumber: string;
  rating: number;
  comment: string | null;
  isGoogleDraft: boolean;
}) {
  const { data: order } = await args.admin
    .from("orders")
    .select("id")
    .eq("organization_id", args.organizationId)
    .eq("outlet_id", args.outletId)
    .eq("order_number", args.orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: { code: "ORDER_NOT_FOUND", message: "Order not found for this QR code." } },
      { status: 404 },
    );
  }

  const { data: existing } = await args.admin
    .from("feedback")
    .select("id")
    .eq("organization_id", args.organizationId)
    .eq("order_id", order.id)
    .maybeSingle();

  if (existing) {
    if (!args.isGoogleDraft) {
      return NextResponse.json({ ok: true, alreadySubmitted: true });
    }
    const { error: updateErr } = await args.admin
      .from("feedback")
      .update({ rating: args.rating, comment: args.comment })
      .eq("id", existing.id)
      .eq("organization_id", args.organizationId);
    if (updateErr) {
      return NextResponse.json(
        { error: { code: "DB_ERROR", message: "Could not update your review right now." } },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true, updated: true });
  }

  const { error: insertErr } = await args.admin.from("feedback").insert({
    organization_id: args.organizationId,
    outlet_id: args.outletId,
    order_id: order.id,
    rating: args.rating,
    comment: args.comment,
  });
  if (insertErr) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save your rating right now." } },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, alreadySubmitted: false }, { status: 201 });
}

async function saveStandaloneGoogleDraft(args: {
  admin: AdminClient;
  organizationId: string;
  outletId: string;
  rating: number;
  comment: string | null;
}) {
  const windowStart = new Date(Date.now() - 60_000).toISOString();
  const { count } = await args.admin
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", args.organizationId)
    .eq("outlet_id", args.outletId)
    .is("order_id", null)
    .gte("created_at", windowStart);

  if ((count ?? 0) >= STANDALONE_RATE_LIMIT_PER_MIN) {
    return NextResponse.json(
      { error: { code: "TOO_MANY_REQUESTS", message: "Too many review submissions. Please wait a moment." } },
      { status: 429 },
    );
  }

  const { error: insertErr } = await args.admin.from("feedback").insert({
    organization_id: args.organizationId,
    outlet_id: args.outletId,
    order_id: null,
    rating: args.rating,
    comment: args.comment,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save your review right now." } },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, alreadySubmitted: false }, { status: 201 });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Feedback is temporarily unavailable." } },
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

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please select a rating from 1 to 5 stars." } },
      { status: 400 },
    );
  }

  const { admin, qr } = await resolveActiveQrByToken(parsed.data.token);
  if (!qr) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: "This QR code is inactive or invalid." } },
      { status: 404 },
    );
  }

  const isGoogleDraft = parsed.data.source === "google";
  const rawComment = parsed.data.comment?.trim() ?? "";
  let storedComment: string | null = rawComment || null;
  if (isGoogleDraft) {
    storedComment = formatGoogleReviewComment(rawComment || "Shared via Google Review Assistant");
  }

  if (parsed.data.orderNumber) {
    return saveOrderFeedback({
      admin,
      organizationId: qr.organization_id,
      outletId: qr.outlet_id,
      orderNumber: parsed.data.orderNumber,
      rating: parsed.data.rating,
      comment: storedComment,
      isGoogleDraft,
    });
  }

  return saveStandaloneGoogleDraft({
    admin,
    organizationId: qr.organization_id,
    outletId: qr.outlet_id,
    rating: parsed.data.rating,
    comment: storedComment,
  });
}
