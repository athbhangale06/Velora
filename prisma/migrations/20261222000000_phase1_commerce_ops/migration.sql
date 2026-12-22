-- VELORA Phase 1 M4/M5 additive migration.
-- Apply with `prisma migrate deploy` ONLY after backing up and reviewing against your live database.
-- All new tables enable Row Level Security with zero permissive anon/authenticated policies.

-- 1. Inventory split: onHand / reserved (non-destructive backfill from stock)
ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "onHand" INTEGER,
  ADD COLUMN IF NOT EXISTS "reserved" INTEGER NOT NULL DEFAULT 0;

UPDATE "Listing" SET "onHand" = "stock" WHERE "onHand" IS NULL;

ALTER TABLE "Listing"
  ALTER COLUMN "onHand" SET NOT NULL,
  ALTER COLUMN "onHand" SET DEFAULT 0;

ALTER TABLE "Listing"
  ADD CONSTRAINT "listing_onhand_non_negative" CHECK ("onHand" >= 0),
  ADD CONSTRAINT "listing_reserved_valid" CHECK ("reserved" >= 0 AND "reserved" <= "onHand");

-- 2. Prevent duplicate NULL variant rows (PostgreSQL 15+)
CREATE UNIQUE INDEX IF NOT EXISTS "cart_item_unique_nnd"
  ON "CartItem" ("cartId", "listingId", "variantId") NULLS NOT DISTINCT;

-- 3. Inventory reservation & immutable stock movement audit tables
CREATE TABLE IF NOT EXISTS "InventoryReservation" (
  "id" TEXT PRIMARY KEY,
  "listingId" TEXT NOT NULL REFERENCES "Listing"("id") ON DELETE RESTRICT,
  "orderId" TEXT REFERENCES "Order"("id") ON DELETE SET NULL,
  "orderItemId" TEXT,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "type" TEXT NOT NULL CHECK ("type" IN ('COD', 'ONLINE_HOLD')),
  "status" TEXT NOT NULL CHECK ("status" IN ('ACTIVE', 'COMMITTED', 'RELEASED', 'EXPIRED')),
  "expiresAt" TIMESTAMPTZ,
  "releasedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "inv_res_active_expiry_idx"
  ON "InventoryReservation" ("status", "expiresAt") WHERE "status" = 'ACTIVE';

CREATE TABLE IF NOT EXISTS "StockMovement" (
  "id" TEXT PRIMARY KEY,
  "listingId" TEXT NOT NULL REFERENCES "Listing"("id") ON DELETE RESTRICT,
  "orderId" TEXT,
  "reservationId" TEXT,
  "deltaOnHand" INTEGER NOT NULL,
  "deltaReserved" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "actorId" UUID,
  "note" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "stock_movement_listing_idx"
  ON "StockMovement" ("listingId", "createdAt" DESC);

-- 4. Returns, Shipments, Notifications, and Support Tickets
CREATE TABLE IF NOT EXISTS "ReturnRequest" (
  "id" TEXT PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id") ON DELETE RESTRICT,
  "orderItemId" TEXT NOT NULL REFERENCES "OrderItem"("id") ON DELETE RESTRICT,
  "profileId" UUID NOT NULL REFERENCES "Profile"("id") ON DELETE RESTRICT,
  "type" TEXT NOT NULL CHECK ("type" IN ('RETURN', 'REPLACEMENT', 'CANCELLATION')),
  "reason" TEXT NOT NULL,
  "comment" TEXT,
  "images" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "status" TEXT NOT NULL DEFAULT 'REQUESTED',
  "inspectionOutcome" TEXT CHECK ("inspectionOutcome" IN ('RESTOCK', 'DAMAGED', 'REJECTED')),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Shipment" (
  "id" TEXT PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id") ON DELETE RESTRICT,
  "provider" TEXT NOT NULL DEFAULT 'MANUAL',
  "carrier" TEXT,
  "trackingNumber" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "failedReason" TEXT,
  "shippedAt" TIMESTAMPTZ,
  "deliveredAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Notification" (
  "id" TEXT PRIMARY KEY,
  "profileId" UUID NOT NULL REFERENCES "Profile"("id") ON DELETE CASCADE,
  "channel" TEXT NOT NULL CHECK ("channel" IN ('IN_APP', 'EMAIL', 'PUSH', 'SMS', 'WHATSAPP')),
  "category" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextRetryAt" TIMESTAMPTZ,
  "lastError" TEXT,
  "idempotencyKey" TEXT UNIQUE,
  "readAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "SupportTicket" (
  "id" TEXT PRIMARY KEY,
  "ticketNumber" TEXT NOT NULL UNIQUE,
  "profileId" UUID REFERENCES "Profile"("id") ON DELETE SET NULL,
  "email" TEXT NOT NULL,
  "orderNumber" TEXT,
  "category" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED')),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Enable Row Level Security on every new table
ALTER TABLE "InventoryReservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ReturnRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Shipment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportTicket" ENABLE ROW LEVEL SECURITY;
