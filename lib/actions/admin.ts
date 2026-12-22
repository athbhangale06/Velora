"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ListingStatus,
  ModerationStatus,
  SellerStatus,
} from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function reviewSellerApplicationAction(
  sellerId: string,
  decision: SellerStatus,
  reason?: string
) {
  const admin = await requireAdmin();

  const seller = await prisma.sellerProfile.findUnique({
    where: { id: sellerId },
  });
  if (!seller) {
    return { ok: false as const, error: "Seller not found." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.sellerProfile.update({
      where: { id: sellerId },
      data: {
        status: decision,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        rejectionReason: reason?.trim() || null,
      },
    });

    if (
      decision === SellerStatus.SUSPENDED ||
      decision === SellerStatus.REJECTED
    ) {
      await tx.listing.updateMany({
        where: { sellerId, status: ListingStatus.ACTIVE },
        data: { status: ListingStatus.PAUSED },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: `SELLER_${decision}`,
        targetType: "SellerProfile",
        targetId: sellerId,
        summary: {
          before: seller.status,
          after: decision,
          reason: reason?.trim() || null,
        },
      },
    });
  });

  revalidatePath("/admin");
  revalidatePath("/admin/seller-approvals");
  revalidatePath("/explore");
  revalidatePath("/products");
  return { ok: true as const };
}

export async function moderateProductAction(
  productId: string,
  nextStatus: ModerationStatus
) {
  const admin = await requireAdmin();

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    return { ok: false as const, error: "Product not found." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: productId },
      data: { status: nextStatus },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: `PRODUCT_${nextStatus}`,
        targetType: "Product",
        targetId: productId,
        summary: { before: product.status, after: nextStatus },
      },
    });
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/products");
  return { ok: true as const };
}

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(4).max(240),
});

export async function createCategoryAction(name: string, description: string) {
  const admin = await requireAdmin();
  const parsed = createCategorySchema.safeParse({ name, description });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid category.",
    };
  }

  const slug = slugify(parsed.data.name);
  const created = await prisma.$transaction(async (tx) => {
    const cat = await tx.category.create({
      data: {
        slug,
        name: parsed.data.name,
        shortName: parsed.data.name,
        description: parsed.data.description,
        image:
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
        imageAlt: parsed.data.name,
        isActive: true,
        isFeatured: false,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "CATEGORY_CREATE",
        targetType: "Category",
        targetId: cat.id,
        summary: { name: cat.name, slug: cat.slug },
      },
    });

    return cat;
  });

  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true as const, categoryId: created.id };
}

export async function renameCategoryAction(categoryId: string, name: string) {
  const admin = await requireAdmin();
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { ok: false as const, error: "Category name is too short." };
  }

  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });
  if (!existing) {
    return { ok: false as const, error: "Category not found." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.category.update({
      where: { id: categoryId },
      data: { name: trimmed, shortName: trimmed },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "CATEGORY_RENAME",
        targetType: "Category",
        targetId: categoryId,
        summary: { before: existing.name, after: trimmed },
      },
    });
  });

  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function toggleCategoryActiveAction(categoryId: string) {
  const admin = await requireAdmin();
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });
  if (!existing) {
    return { ok: false as const, error: "Category not found." };
  }

  const nextActive = !existing.isActive;
  await prisma.$transaction(async (tx) => {
    await tx.category.update({
      where: { id: categoryId },
      data: { isActive: nextActive },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "CATEGORY_TOGGLE",
        targetType: "Category",
        targetId: categoryId,
        summary: { before: existing.isActive, after: nextActive },
      },
    });
  });

  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true as const, isActive: nextActive };
}

export async function deleteCategoryAction(categoryId: string) {
  const admin = await requireAdmin();
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
    include: { _count: { select: { products: true } } },
  });

  if (!existing) {
    return { ok: false as const, error: "Category not found." };
  }
  if (existing._count.products > 0) {
    return {
      ok: false as const,
      error: "Cannot delete a category that still contains products.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.category.delete({ where: { id: categoryId } });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "CATEGORY_DELETE",
        targetType: "Category",
        targetId: categoryId,
        summary: { name: existing.name, slug: existing.slug },
      },
    });
  });

  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true as const };
}
