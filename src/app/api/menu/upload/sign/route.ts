import { NextResponse } from "next/server";
import { getServerEnv, isCloudinaryConfigured } from "@/config/env";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { buildTenantMenuFolder } from "@/lib/storage/cloudinary-url";
import { signCloudinaryUploadParams } from "@/lib/storage/cloudinary";

/**
 * Issues a short-lived signed upload payload so the browser can upload dish photos
 * directly to Cloudinary CDN (single fast hop, zero Vercel body overhead).
 * Automatically falls back to `{ provider: "supabase" }` when Cloudinary env vars are absent.
 */
export async function POST() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Please sign in and complete workspace setup before uploading photos.",
        },
      },
      { status: 401 },
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ provider: "supabase" as const });
  }

  const env = getServerEnv();
  const cloudName = env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = env.CLOUDINARY_API_KEY!;
  const apiSecret = env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = buildTenantMenuFolder(ctx.organizationId);
  const signature = signCloudinaryUploadParams({ folder, timestamp }, apiSecret);

  return NextResponse.json({
    provider: "cloudinary" as const,
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
  });
}
