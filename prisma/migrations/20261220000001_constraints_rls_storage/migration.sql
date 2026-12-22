-- VELORA: Domain CHECK constraints, Trigram search indexes, and Row Level Security

-- 1. CHECK constraints
ALTER TABLE "Listing"
  ADD CONSTRAINT "listing_stock_non_negative" CHECK ("stock" >= 0),
  ADD CONSTRAINT "listing_price_positive" CHECK ("pricePaise" > 0),
  ADD CONSTRAINT "listing_compare_at_valid" CHECK ("compareAtPaise" >= "pricePaise");

ALTER TABLE "CartItem"
  ADD CONSTRAINT "cart_item_quantity_positive" CHECK ("quantity" > 0);

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "order_item_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_item_unit_price_positive" CHECK ("unitPricePaise" > 0);

ALTER TABLE "Review"
  ADD CONSTRAINT "review_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5);

-- 2. Postgres trigram indexes for fast ILIKE search on name, brand, description
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "product_name_trgm_idx"
  ON "Product" USING GIN ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "product_brand_trgm_idx"
  ON "Product" USING GIN ("brand" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "product_description_trgm_idx"
  ON "Product" USING GIN ("description" gin_trgm_ops);

-- 3. Enable Row Level Security on all public-schema tables.
-- No permissive policies are added for anon/authenticated roles so PostgREST
-- cannot read or mutate tables directly; Prisma connects as the server role.
ALTER TABLE "Profile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SellerProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Listing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Address" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Cart" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CartItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Wishlist" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WishlistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
