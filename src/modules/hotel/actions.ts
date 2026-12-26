"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

export type RoomStatusValue =
  | "available"
  | "occupied"
  | "dirty"
  | "cleaning"
  | "maintenance";

export interface HotelActionResult {
  ok: boolean;
  message: string;
}

export async function createRoomAction(
  _prev: HotelActionResult | null,
  formData: FormData,
): Promise<HotelActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Please sign in to add rooms." };
  }

  const rawRoom = formData.get("roomNumber");
  const rawFloor = formData.get("floorLabel");
  const roomNumber = typeof rawRoom === "string" ? rawRoom.trim() : "";
  const floorLabel = typeof rawFloor === "string" ? rawFloor.trim() || null : null;

  if (!roomNumber) {
    return { ok: false, message: "Enter a room number (e.g. 101, 204, Suite A)." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("rooms").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    room_number: roomNumber.slice(0, 24),
    floor_label: floorLabel ? floorLabel.slice(0, 40) : null,
    status: "available",
    is_active: true,
  });

  if (error) {
    if (error.message.toLowerCase().includes("duplicate") || error.message.toLowerCase().includes("unique")) {
      return { ok: false, message: `Room "${roomNumber}" already exists.` };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/hotel");
  return { ok: true, message: `Room ${roomNumber} added.` };
}

export async function updateRoomStatusAction(
  roomId: string,
  status: RoomStatusValue,
): Promise<HotelActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("rooms")
    .update({ status })
    .eq("id", roomId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/hotel");
  return { ok: true, message: `Room marked ${status}.` };
}

export async function deleteRoomAction(roomId: string): Promise<HotelActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("rooms")
    .delete()
    .eq("id", roomId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/hotel");
  return { ok: true, message: "Room deleted." };
}
