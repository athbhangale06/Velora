import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGES_PER_LISTING = 6;

const uploadRequestSchema = z.object({
  listingId: z.string().min(1),
  mimeType: z.enum(ALLOWED_MIME),
  fileSizeBytes: z.number().int().positive().max(MAX_FILE_BYTES),
});

export async function POST(request: Request) {
  try {
    const seller = await requireApprovedSeller();
    const body = await request.json();
    const parsed = uploadRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid image metadata. Max 5 MB, JPEG/PNG/WebP only." },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findFirst({
      where: {
        id: parsed.data.listingId,
        sellerId: seller.sellerProfile.id,
      },
      include: { _count: { select: { images: true } } },
    });

    if (!listing) {
      return NextResponse.json(
        { error: "Listing not found." },
        { status: 404 }
      );
    }

    if (listing._count.images >= MAX_IMAGES_PER_LISTING) {
      return NextResponse.json(
        { error: `Maximum ${MAX_IMAGES_PER_LISTING} images per listing.` },
        { status: 400 }
      );
    }

    const ext =
      parsed.data.mimeType === "image/png"
        ? "png"
        : parsed.data.mimeType === "image/webp"
        ? "webp"
        : "jpg";

    const storagePath = `${seller.sellerProfile.id}/${listing.id}/${Date.now()}.${ext}`;
    const adminClient = createSupabaseAdminClient();

    const { data, error } = await adminClient.storage
      .from("product-images")
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Signed upload URL error:", error);
      return NextResponse.json(
        { error: "Failed to create upload URL." },
        { status: 500 }
      );
    }

    const { data: pub } = adminClient.storage
      .from("product-images")
      .getPublicUrl(storagePath);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      token: data.token,
      storagePath,
      publicUrl: pub.publicUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Upload URL handler error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
