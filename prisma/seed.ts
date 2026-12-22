/**
 * Idempotent database seed for VELORA.
 * - Creates Supabase Auth users via the Admin API when NEXT_PUBLIC_SUPABASE_URL
 *   and SUPABASE_SERVICE_ROLE_KEY are configured (or falls back to deterministic
 *   UUIDs for local Postgres-only seeding).
 * - Upserts Categories, Profiles, SellerProfiles (approved & pending), Products,
 *   ProductVariants, ProductImages, Listings (integer paise), Reviews, and Orders.
 */
import { createClient } from "@supabase/supabase-js";
import {
  FulfilmentStatus,
  ListingStatus,
  ModerationStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  PrismaClient,
  Role,
  SellerStatus,
} from "@prisma/client";
import { CATEGORIES } from "../data/categories";
import { ORDERS, USERS } from "../data/orders";
import { PRODUCTS } from "../data/products";
import { REVIEWS } from "../data/reviews";
import { SELLERS } from "../data/sellers";

const prisma = new PrismaClient();

async function ensureAuthUser(
  email: string,
  name: string,
  fallbackUuid: string
): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes("your-project-ref")) {
    return fallbackUuid;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  const existing = listData?.users?.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );
  if (existing) return existing.id;

  const seedPassword = process.env.SEED_DEMO_PASSWORD?.trim();
  if (!seedPassword || seedPassword.length < 12) {
    return fallbackUuid;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: seedPassword,
    email_confirm: true,
    user_metadata: { name },
  });

  if (error || !data.user) {
    throw new Error(`Failed to create auth user ${email}: ${error?.message}`);
  }
  return data.user.id;
}

function deterministicUuid(index: number): string {
  const hex = index.toString(16).padStart(12, "0");
  return `00000000-0000-4000-8000-${hex}`;
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to run dev seed script when NODE_ENV=production."
    );
  }
  console.log("Seeding VELORA database...");

  // 1. Categories
  const categoryIdMap = new Map<string, string>();
  for (let i = 0; i < CATEGORIES.length; i++) {
    const cat = CATEGORIES[i];
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        image: cat.image,
        imageAlt: cat.imageAlt,
        isActive: cat.isActive,
        isFeatured: cat.isFeatured,
        sortOrder: i,
      },
      create: {
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        image: cat.image,
        imageAlt: cat.imageAlt,
        isActive: cat.isActive,
        isFeatured: cat.isFeatured,
        sortOrder: i,
      },
    });
    categoryIdMap.set(cat.slug, row.id);
  }

  // 2. Customer Profiles
  const customerProfileIds: string[] = [];
  for (let i = 0; i < USERS.length; i++) {
    const u = USERS[i];
    if (u.role === "seller") continue;
    const authId = await ensureAuthUser(
      u.email,
      u.name,
      deterministicUuid(100 + i)
    );
    await prisma.profile.upsert({
      where: { id: authId },
      update: { email: u.email, name: u.name, city: u.city },
      create: {
        id: authId,
        email: u.email,
        name: u.name,
        role: Role.CUSTOMER,
        city: u.city,
      },
    });
    customerProfileIds.push(authId);
  }

  // 3. Seller Profiles (both approved and pending)
  const sellerIdMap = new Map<string, string>();
  for (let i = 0; i < SELLERS.length; i++) {
    const s = SELLERS[i];
    const email = `${s.slug}@sellers.velora.in`;
    const authId = await ensureAuthUser(
      email,
      s.name,
      deterministicUuid(200 + i)
    );

    await prisma.profile.upsert({
      where: { id: authId },
      update: { email, name: s.name, city: s.city, role: Role.SELLER },
      create: {
        id: authId,
        email,
        name: s.name,
        role: Role.SELLER,
        city: s.city,
      },
    });

    const sellerStatus =
      s.status === "approved"
        ? SellerStatus.APPROVED
        : s.status === "rejected"
        ? SellerStatus.REJECTED
        : SellerStatus.PENDING;

    const sp = await prisma.sellerProfile.upsert({
      where: { slug: s.slug },
      update: {
        businessName: s.name,
        city: s.city,
        state: s.state,
        status: sellerStatus,
        description: s.description,
        responseTime: s.responseTime,
        rating: s.rating,
        reviewCount: s.reviewCount,
        joinedYear: s.joinedYear,
      },
      create: {
        id: s.id,
        profileId: authId,
        slug: s.slug,
        businessName: s.name,
        city: s.city,
        state: s.state,
        status: sellerStatus,
        description: s.description,
        responseTime: s.responseTime,
        rating: s.rating,
        reviewCount: s.reviewCount,
        joinedYear: s.joinedYear,
      },
    });
    sellerIdMap.set(s.id, sp.id);
  }

  // 4. Products, Default Variants, Images, and Listings (in Paise)
  const listingMap = new Map<string, string>();
  for (const p of PRODUCTS) {
    const categoryId = categoryIdMap.get(p.categorySlug);
    if (!categoryId) continue;

    const modStatus =
      p.moderationStatus === "approved"
        ? ModerationStatus.APPROVED
        : p.moderationStatus === "flagged"
        ? ModerationStatus.FLAGGED
        : ModerationStatus.PENDING;

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        brand: p.brand,
        categoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        specs: p.specifications as unknown as Prisma.InputJsonValue,
        highlights: p.highlights as unknown as Prisma.InputJsonValue,
        status: modStatus,
        isCurated: p.isCurated,
        popularityScore: p.popularityScore,
        ratingAvg: p.rating,
        reviewCount: p.reviewCount,
      },
      create: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        categoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        specs: p.specifications as unknown as Prisma.InputJsonValue,
        highlights: p.highlights as unknown as Prisma.InputJsonValue,
        status: modStatus,
        isCurated: p.isCurated,
        popularityScore: p.popularityScore,
        ratingAvg: p.rating,
        reviewCount: p.reviewCount,
      },
    });

    // Products without explicit options keep the existing standard variant.
    const variants = p.variants?.length
      ? p.variants
      : [{
          id: `${p.id}-variant-standard`,
          sku: `VLR-${p.id.toUpperCase()}-STD`,
          title: "Standard Edition",
          attributes: { edition: "Standard" },
        }];
    const variantIdBySku = new Map<string, string>();
    for (const option of variants) {
      const variant = await prisma.productVariant.upsert({
        where: { sku: option.sku },
        update: {
          productId: product.id,
          title: option.title,
          attributes: option.attributes as Prisma.InputJsonValue,
        },
        create: {
          productId: product.id,
          sku: option.sku,
          title: option.title,
          attributes: option.attributes as Prisma.InputJsonValue,
        },
      });
      variantIdBySku.set(option.sku, variant.id);
    }
    const variantId = variantIdBySku.get(variants[0].sku)!;

    // Replace product images cleanly
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    for (let idx = 0; idx < p.images.length; idx++) {
      const img = p.images[idx];
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: img.url,
          alt: img.alt,
          position: idx,
        },
      });
    }

    // Listings (convert INR -> integer paise)
    for (const o of p.offers) {
      const sellerId = sellerIdMap.get(o.sellerId);
      if (!sellerId) continue;

      const listing = await prisma.listing.upsert({
        where: {
          sellerId_productId_variantId: {
            sellerId,
            productId: product.id,
            variantId,
          },
        },
        update: {
          pricePaise: o.price * 100,
          compareAtPaise: o.originalPrice * 100,
          stock: o.stock,
          deliveryDaysMin: o.deliveryDaysMin,
          deliveryDaysMax: o.deliveryDaysMax,
          freeShipping: o.freeShipping,
          warranty: o.warranty,
          status: ListingStatus.ACTIVE,
        },
        create: {
          id: o.id,
          productId: product.id,
          variantId,
          sellerId,
          pricePaise: o.price * 100,
          compareAtPaise: o.originalPrice * 100,
          stock: o.stock,
          deliveryDaysMin: o.deliveryDaysMin,
          deliveryDaysMax: o.deliveryDaysMax,
          freeShipping: o.freeShipping,
          warranty: o.warranty,
          status: ListingStatus.ACTIVE,
        },
      });
      listingMap.set(`${p.id}:${sellerId}`, listing.id);
    }
  }

  // 5. Reviews
  for (let i = 0; i < REVIEWS.length; i++) {
    const r = REVIEWS[i];
    const reviewerId =
      customerProfileIds[i % customerProfileIds.length] ??
      deterministicUuid(100);
    await prisma.review.upsert({
      where: {
        profileId_productId: {
          profileId: reviewerId,
          productId: r.productId,
        },
      },
      update: {
        rating: r.rating,
        title: r.title,
        comment: r.comment,
      },
      create: {
        id: r.id,
        productId: r.productId,
        profileId: reviewerId,
        authorName: r.authorName,
        city: r.city,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedPurchase: r.verifiedPurchase,
        sellerName: r.sellerName,
      },
    });
  }

  // 6. Sample Orders
  const defaultCustomerId = customerProfileIds[0] ?? deterministicUuid(100);
  for (const ord of ORDERS) {
    const totalPaise = ord.total * 100;
    const status =
      ord.status === "delivered"
        ? OrderStatus.DELIVERED
        : ord.status === "shipped"
        ? OrderStatus.SHIPPED
        : ord.status === "confirmed"
        ? OrderStatus.CONFIRMED
        : OrderStatus.PENDING;

    const paymentMethod =
      ord.paymentMethod === "Card"
        ? PaymentMethod.Card
        : ord.paymentMethod === "COD"
        ? PaymentMethod.COD
        : PaymentMethod.UPI;

    const createdOrder = await prisma.order.upsert({
      where: { orderNumber: ord.orderNumber },
      update: {},
      create: {
        id: ord.id,
        orderNumber: ord.orderNumber,
        profileId: defaultCustomerId,
        addressSnapshot: ord.address as unknown as Prisma.InputJsonValue,
        subtotalPaise: totalPaise,
        discountPaise: 0,
        deliveryPaise: 0,
        totalPaise,
        status,
        paymentMethod,
        paymentStatus: PaymentStatus.DEMO,
        idempotencyKey: `seed-${ord.orderNumber}`,
      },
    });

    const existingItems = await prisma.orderItem.count({
      where: { orderId: createdOrder.id },
    });
    if (existingItems === 0) {
      for (const item of ord.items) {
        const listingId = listingMap.get(`${item.productId}:${item.sellerId}`);
        if (!listingId) continue;

        const fStatus =
          ord.status === "delivered"
            ? FulfilmentStatus.DELIVERED
            : ord.status === "shipped"
            ? FulfilmentStatus.SHIPPED
            : ord.status === "confirmed"
            ? FulfilmentStatus.CONFIRMED
            : FulfilmentStatus.PENDING;

        await prisma.orderItem.create({
          data: {
            orderId: createdOrder.id,
            listingId,
            productId: item.productId,
            sellerId: item.sellerId,
            productName: item.productName,
            variantTitle: "Standard Edition",
            sellerName: item.sellerName,
            unitPricePaise: item.price * 100,
            quantity: item.quantity,
            fulfilmentStatus: fStatus,
            statusHistory: [
              { status: fStatus, at: new Date().toISOString() },
            ],
          },
        });
      }
    }
  }

  console.log("VELORA seed completed.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
