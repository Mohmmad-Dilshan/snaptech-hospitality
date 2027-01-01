import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "snaptech-management",
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
