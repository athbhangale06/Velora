# VELORA Phase 1 — Architecture & Milestone Plan

**Status:** Draft — **awaiting approval before modifying application code.**
**Companion docs:** [audit.md](./audit.md) | [progress.md](./progress.md)

---

## 1. Core Architectural Decisions

- **Framework:** Keep Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript (strict), Tailwind CSS v4, Prisma `6.19.3`, Supabase (PostgreSQL, Auth, Storage), Zod v4, Lucide React, Vitest.
- **Layering:**
  - `app/**` — Thin Server Component pages, layouts, and Route Handlers.
  - `components/**` — Presentational UI; Client Components (`"use client"`) only for interactivity.
  - `services/**` — Server-only business logic and domain queries (catalog, search, cart, wishlist, compare, checkout, orders, inventory, returns, shipping, reviews, notifications, support, admin).
  - `lib/**` — Pure utilities (`format.ts`, `validation.ts`, `errors.ts`, `redirects.ts`, `theme.ts`), infra singletons (`prisma.ts`, `supabase/*`), auth guards (`auth.ts`), rate limiter (`rate-limit.ts`).
  - `prisma/**` — Schema (`schema.prisma`), versioned SQL migrations (`migrations/**`), dev-only seed (`seed.ts`), admin bootstrap (`bootstrap-admin.ts`).
- **Response & Error Handling:** Central `AppError` / `Result<T>` contract for Server Actions and Route Handlers (`{ ok: true, data } | { ok: false, error: { code, message, fieldErrors? } }`). No swallowed exceptions or leaking stack traces/DB errors to clients.
- **Security Principle:** Every private read and write authorizes on the server via `requireUser()` / `requireAdmin()` / `requireApprovedSeller()` reading authoritative `Profile` rows from PostgreSQL. Never rely on RLS to guard Prisma queries, while keeping strict RLS enabled on all public-schema tables so PostgREST cannot bypass the app layer.
- **Multi-Seller Future-Proofing:** Keep `Product` (canonical) → `ProductVariant` (unique SKU) → `Listing` (seller-specific price, stock, delivery window). Phase 1 operates storefront + staff ops without seller onboarding/commissions, but never collapses price/stock onto `Product`.

### Key Trade-offs
| Decision | Choice | Trade-off |
| --- | --- | --- |
| Search engine | PostgreSQL FTS (`tsvector`) + `pg_trgm` | Zero extra infra cost and transactional consistency now; slightly less nuanced ranking than Meilisearch/Typesense, mitigated by keeping a `SearchService` interface so an engine can be swapped in later. |
| Rate limiting | DB/Upstash-backed interface with in-memory dev fallback | Avoids adding Redis immediately while allowing safe multi-instance production upgrade via one env flag (`UPSTASH_REDIS_REST_URL`). In-memory fallback gets TTL eviction so it never leaks memory. |
| Payments | Cash on Delivery (COD) live; `PaymentProvider` interface + 15-min reservation logic tested now | Zero risk of fake payment success; ready to wire Razorpay in Phase 2 with minimal changes. |
| Shipping | `ShippingProvider` interface + internal shipment/serviceability table | Real manual tracking updates work today; ready to plug in Shiprocket later. |
| Themes | CSS custom properties + `data-theme="light" \| "dark"` + inline pre-hydration script | Zero flash/hydration mismatch, tiny bundle cost, no extra dependency like `next-themes` required. |
| 3D / Video media | Lazy client components mounted on click/tab only | Protects LCP/INP on low-end Android phones; no heavy 3D bundle loaded unless a product has a real GLB/GLTF asset. |

---

## 2. Database Schema & Migration Plan

All schema changes live in `prisma/schema.prisma`, with versioned SQL migrations for Postgres-specific constructs (`CHECK` constraints, `NULLS NOT DISTINCT` unique indexes, `tsvector` generated column + GIN index, `pg_trgm` indexes, RLS policies). **No destructive resets** — all migrations are additive or carefully backfilled.

### Existing Models to Refine
1. **`Listing`**
   - Replace/expand `stock` into **`onHand Int`** and **`reserved Int @default(0)`** (`available = onHand - reserved`). Migrate existing `stock` → `onHand` with `reserved = 0` inside a single migration (non-destructive backfill).
   - Add `CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "reserved" <= "onHand")`.
   - Enforce unique index with `NULLS NOT DISTINCT` on `("sellerId", "productId", "variantId")`.
2. **`CartItem`**
   - Enforce unique index with `NULLS NOT DISTINCT` on `("cartId", "listingId", "variantId")` so guest/user merges can never duplicate null-variant rows.
3. **`Product`**
   - Add `model String?` for model-number search.
   - Add Postgres `searchVector tsvector` (generated or trigger-maintained) indexing `name`, `brand`, `model`, `shortDescription`, and aggregated variant SKUs, plus GIN index and existing `pg_trgm` indexes.
   - Add `compareGroup String?` (or derive from `Category.rootId` / `Category.compareGroup`) to strictly block comparing incompatible categories.
4. **`Category`**
   - Add `specSchema Json?` (category-specific spec definitions for filters & comparison table, e.g. Processor/RAM/Battery for phones).
   - Add `returnWindowDays Int @default(7)`, `isReturnable Boolean @default(true)`, `isReplaceable Boolean @default(true)`, `cancellationCutoffStatus FulfilmentStatus @default(SHIPPED)`.
5. **`Wishlist`**
   - Remove `@unique` on `profileId` (1:N relationship: a user can own multiple named wishlists).
   - Add `name String @default("Saved Items")`, `isDefault Boolean @default(false)`, `updatedAt DateTime`.
   - Keep `@@unique([wishlistId, productId])` on `WishlistItem` (plus optional `variantId`).
6. **`Order` & `OrderItem`**
   - Expand `OrderStatus` / fulfilment enum to cover: `PLACED`, `CONFIRMED`, `PACKED`, `SHIPPED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`, `FAILED`, `RETURNED`.
   - Split status fields cleanly:
     - `fulfilmentStatus` (enum above)
     - `paymentMethod`: `COD` active (`ONLINE_PENDING` reserved in type/interface for Razorpay later; never selectable in UI yet)
     - `paymentStatus`: `PENDING`, `COD_DUE`, `PAID`, `FAILED`, `REFUND_PENDING`, `REFUNDED` (remove `DEMO`)
     - `returnStatus`: `NONE`, `REQUESTED`, `APPROVED`, `PICKED_UP`, `RECEIVED`, `INSPECTED`, `COMPLETED`, `REJECTED`
     - `refundStatus`: `NONE`, `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`
   - Add `invoiceNumber String? @unique`, `taxBreakdown Json?` (GST snapshot), `placedAt`, `cancelledAt`, `cancelReason`, `notes`.
   - Keep immutable `addressSnapshot`, `productName`, `variantTitle`, `sellerName`, `sku`, `unitPricePaise` on `Order` / `OrderItem`.
7. **`Review`**
   - Add `status` (`PUBLISHED`, `PENDING`, `HIDDEN`, `REJECTED`), `photos Json @default("[]")`, `updatedAt`, `editedAt`, and FK relation to `OrderItem` (unique where non-null) to enforce delivered-buyer-only reviews.

### New Models
- **`ProductMedia`** — `id`, `productId`, `variantId?`, `type` (`IMAGE`, `VIDEO`, `MODEL_3D`), `url`, `storagePath?`, `alt`, `posterUrl?`, `mimeType`, `sizeBytes`, `position`, `metadata Json?`.
- **`StockMovement`** — immutable audit log (`id`, `listingId`, `orderId?`, `reservationId?`, `deltaOnHand`, `deltaReserved`, `reason` enum: `ADJUSTMENT`, `ORDER_RESERVE`, `ORDER_DEDUCT`, `CANCEL_RELEASE`, `EXPIRE_RELEASE`, `RETURN_RESTOCK`, `RETURN_DAMAGED`, `actorId?`, `note?`, `createdAt`).
- **`InventoryReservation`** — `id`, `listingId`, `orderId?`, `orderItemId?`, `quantity`, `type` (`COD`, `ONLINE_HOLD`), `status` (`ACTIVE`, `COMMITTED`, `RELEASED`, `EXPIRED`), `expiresAt?`, `releasedAt?`, `createdAt`.
- **`ReturnRequest`** + **`ReturnEvent`** — type (`RETURN`, `REPLACEMENT`, `CANCELLATION`), reason, comment, images, status, inspection outcome (`RESTOCK`, `DAMAGED`, `REJECTED`), refund amount snapshot, timestamps.
- **`Shipment`** + **`ShipmentEvent`** — provider (`MANUAL`, future `SHIPROCKET`), tracking number, carrier, status, failed delivery reason, delivery estimate window (only when real data exists), PIN serviceability rules (`ServiceablePincode` or `ShippingZone`).
- **`ReviewReport`** + **`ReviewModerationEvent`** — customer report reason & staff internal moderation history.
- **`Notification`** + **`NotificationPreference`** + **`PushSubscription`** — channel (`IN_APP`, `EMAIL`, `PUSH`, `SMS`, `WHATSAPP`), category (`ORDER`, `PAYMENT`, `RETURN`, `ACCOUNT_SECURITY`, `SUPPORT`, `MARKETING`), delivery status (`PENDING`, `SENT`, `FAILED`, `SKIPPED`), attempts, `nextRetryAt`, error message, `idempotencyKey`.
- **`FaqItem`** + **`SupportTicket`** + **`SupportMessage`** — unique ticket number (`VLR-SUP-...`), category, order link, status (`OPEN`, `IN_PROGRESS`, `WAITING_CUSTOMER`, `RESOLVED`), staff internal/public replies.

### RLS & Migration Discipline
- Every new table gets `ALTER TABLE "..." ENABLE ROW LEVEL SECURITY;` with zero permissive `anon`/`authenticated` policies.
- Versioned SQL migration files live under `prisma/migrations/`.

---

## 3. Core Flows & Service Design

### Authentication (Supabase Auth)
- **Central env helper:** `lib/supabase/env.ts` reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY || NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` consistently across `proxy.ts`, `lib/auth.ts`, `lib/supabase/server.ts`, and `lib/supabase/client.ts`.
- **Safe redirect helper:** `lib/redirects.ts` validates relative internal paths (rejecting `//`, `/\`, `javascript:`, external origins).
- **Methods:**
  1. Email + password (`/login`, `/register`, `/forgot-password`, `/verify-email`).
  2. Google OAuth (preserving existing flow & `/auth/callback`, adding guest cart + wishlist merge on callback).
  3. Passwordless **email OTP code** (6-digit numeric code via `signInWithOtp` / `verifyOtp`, **not** magic link). Includes expiry countdown, resend cooldown (60s), rate limits, clear invalid/expired messages, and safe handling when an email is already registered via another method.
- **Double-submit prevention:** Pending button states + disabled inputs during submission.

### Guest Cart, Wishlists & Compare
- **Cart:** Guest cart stays server-side via HMAC-signed `httpOnly` cookie. On login (password, OTP, or Google callback), `mergeGuestCartIntoUserCart(profileId)` runs inside a single transaction, sums matching `(listingId, variantId)` quantities, caps at `available = onHand - reserved`, returns structured adjustment notices (never silently drops items), and deletes the guest cart row + cookie so repeated merges cannot double quantities. `clearCart()` deletes DB rows too.
- **Wishlists:** Guests keep items in `localStorage` (with safe hydration). Authenticated users get multiple named wishlists in PostgreSQL (create, rename, delete, move to cart, no duplicates per list). Login merges guest items into the user's default list idempotently with notice if any product is unavailable.
- **Compare:** Preserve & repair existing feature. Max 4 products, button on `ProductCard` and PDP, persistent floating tray across storefront pages, dedicated `/compare` page fetching only compared IDs, blocks incompatible categories with clear toast/message, aligns category-specific specs and labels missing values `"Unavailable"`.

### Checkout, Inventory & Orders
- **Checkout:** Cart → Auth gate → Address selection/creation (Indian 6-digit PIN & 10-digit mobile validation) → Payment method (**COD only**) → Server-validated review (recalculates prices, GST, shipping, stock; flags any drift before confirming) → Idempotent order placement (`idempotencyKey` unique per `(profileId, idempotencyKey)`) → Confirmation.
- **Atomic Inventory Engine (`services/inventory.ts`):**
  - Conditional atomic SQL `UPDATE "Listing" SET "reserved" = "reserved" + $qty WHERE id = $id AND ("onHand" - "reserved") >= $qty` inside `prisma.$transaction` (prevents overselling under concurrent buyers).
  - COD reserves on placement (`reserved += qty`), deducts at shipment (`onHand -= qty`, `reserved -= qty`).
  - Pre-shipment cancellation releases reservation (`reserved -= qty`) **exactly once** (guarded by reservation status transition `ACTIVE → RELEASED`).
  - Return restock happens **only** after staff marks inspection as `RESTOCK` (`onHand += qty`).
  - Future online payment hold (`ONLINE_HOLD`) sets `expiresAt = now + 15 min`; expiry sweep atomically transitions `ACTIVE → EXPIRED` and releases `reserved -= qty`. Fully unit & concurrency tested now without a live gateway.
- **Order State Machine (`services/orders.ts`):** Explicit transition table for `PLACED → CONFIRMED → PACKED → SHIPPED → OUT_FOR_DELIVERY → DELIVERED`, plus `CANCELLED` (before shipment), `FAILED`, `RETURNED`. Rejects invalid transitions server-side and appends `statusHistory` + `AuditLog`.

### Notifications & Background Jobs
- **`services/notifications.ts`:** Single entrypoint writing `Notification` rows with `idempotencyKey`, respecting `NotificationPreference` (and mandatory transactional overrides for security/OTP/order confirmation).
- **Channels:** In-app (DB), Email (`EmailProvider` interface — Resend/SMTP), Web Push (`PushProvider` interface with permission UX), SMS & WhatsApp (interfaces only, no fake sends).
- **Background jobs:** Expose a secret-protected internal cron route `POST /api/internal/jobs/tick` (protected by `CRON_SECRET` constant-time check) that runs:
  1. `expireStaleReservations()` (releases expired 15-min online holds).
  2. `processNotificationRetries()` (retries failed notifications with exponential backoff).
  - Works seamlessly on Vercel Cron, GitHub Actions, Railway/Render cron, or Supabase `pg_cron`.

---

## 4. Security Plan

1. **Immediate fixes (M1):**
   - Add `requireAdmin()` to `app/admin/layout.tsx` AND every admin Server Component page / data loader.
   - Add `requireUser()` to `app/(storefront)/account/page.tsx` and scope queries strictly to `profileId: user.id`.
   - Fix `lib/supabase/env.ts` so `proxy.ts` and `lib/auth.ts` accept `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - Fix open redirects in `loginAction`, `auth/callback`, and `AuthFormClient`.
   - Remove hardcoded passwords from `prisma/bootstrap-admin.ts` (require env var) and gate `prisma/seed.ts` to `NODE_ENV !== "production"`.
2. **Input validation & integrity:** Zod v4 schemas on every Server Action and Route Handler; never trust client prices, totals, stock, roles, or user IDs.
3. **Rate limiting:** Apply to login, register, OTP send/verify, password reset, checkout, review submit/report, and support ticket creation. Add TTL eviction and optional Upstash adapter.
4. **Uploads:** Server-issued signed URLs with MIME allowlist, size limit, ownership check, and random storage paths (no user-supplied filenames in paths). Extend for review/return photos and admin product media.
5. **Headers & CSRF:** Keep `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`; add `Permissions-Policy` and baseline CSP (tailored for Supabase + Google + fonts). Use `sameSite: "lax"`, `httpOnly`, `secure` cookies.

---

## 5. Milestones & Order of Work

### M1: Foundation & Critical Fixes
- Remove/isolate nested `velora/` starter directory (after your confirmation) or exclude from `tsconfig.json` & `eslint.config.mjs`.
- Fix `lib/supabase/env.ts`, `lib/auth.ts`, `proxy.ts`, open-redirect guard, `app/admin/orders/page.tsx` type error, `app/admin/layout.tsx` + all admin pages `requireAdmin()`, `account/page.tsx` auth scoping.
- Central `AppError` / `Result<T>` response helpers, `lib/rate-limit.ts` cleanup & interface, remove hardcoded passwords/fake data UI.
- Set up `vitest.config.ts` and baseline unit tests.
- Complete design tokens in `app/globals.css` (Light + Dark semantic tokens, spacing, typography, states) + shared UI primitives (dialog, toast/notification, skeleton, theme provider).
- Verify `tsc`, `lint`, `test`, and build status.

### M2: Storefront & Discovery
- Light / Dark / System theme switcher (zero flash, zero hydration mismatch).
- Header redesign: account dropdown (Sign In / Register / Google / Account), search autocomplete, category nav, mobile nav, active states.
- PostgreSQL FTS + `pg_trgm` search service (name, brand, model, SKU, typo tolerance, pagination, DB-level price sorting, brand/price/rating/spec filters).
- PDP enhancements: genuine media gallery (images + lazy video + lazy GLB/GLTF 3D viewer only when asset exists), variants, specifications, delivery info, Add to Cart, Buy Now, Wishlist, Compare.
- Performance baseline + fixes (LCP < 2.5s, INP < 200ms, CLS < 0.1 on mobile, no horizontal overflow/nested scrollbars).

### M3: Customer Features (Auth, Cart, Wishlists, Compare)
- Email OTP code auth flow + `/verify-email`, resend cooldown, rate limits, safe multi-method email handling, guest cart & wishlist merge on all sign-in methods including Google OAuth.
- Multiple named wishlists (create, rename, remove, move to cart, current price & availability).
- Repair Compare: max 4, `ProductCard` button, floating tray, category compatibility blocking, category-specific specs with `"Unavailable"` markers.
- Tests covering #1, #2, #3 from brief.

### M4: Orders, Inventory, Checkout, Returns, Shipping & Admin Ops
- Additive Prisma schema migration for `onHand`/`reserved`, `StockMovement`, `InventoryReservation`, expanded order/payment/return/refund enums, `ReturnRequest`, `Shipment`, `ServiceablePincode`.
- Atomic inventory engine + 15-min online hold expiry logic.
- Address CRUD (Indian PIN validation) + real idempotent COD checkout + order history/details/invoices/reorder + enforced state machine.
- Returns/replacements/cancellations with category policies & eligibility explanations.
- Shipping serviceability/charges/tracking + `ShippingProvider` interface.
- Role-protected Admin Ops UI (products, stock, media, orders, shipments, returns, refunds, review moderation, support replies).
- Tests covering #4, #5, #6, #7, #9, #11.

### M5: Reviews, Notifications & Support
- Delivered-buyer-only reviews (1–5, text, photos, edit/delete, report, moderation history) + real rating/count aggregation.
- Central notification service (in-app, email, Web Push, SMS/WhatsApp interfaces, preferences, marketing consent/unsubscribe, retry cron endpoint).
- Help centre, FAQs, support tickets with unique IDs, staff replies, email updates, and status workflow.
- Tests covering #8, #10.

### M6: Release Readiness
- Full test suite (unit, integration, DB, E2E including mobile & all themes — #12).
- Security & WCAG 2.2 AA accessibility pass.
- Mobile performance measurement (LCP/INP/CLS) & production build check.
- Deployment checklist (`docs/deployment-checklist.md`).

---

## 6. Decisions to Confirm Before Building

Please confirm your preferences on these items (our recommendation is listed first):

1. **Nested `velora/` starter directory:**
   - *Recommendation:* Delete `d:\Project\ecommerce\velora\velora\` (it is an unused duplicate Supabase starter template breaking `tsc` and `eslint`). Confirm it contains nothing you want to keep.
2. **Hosting platform & scheduled jobs:**
   - *Recommendation:* **Vercel** (native Next.js 16 support + Vercel Cron calling `POST /api/internal/jobs/tick` every 5 minutes for reservation expiry and notification retries), paired with **Supabase PostgreSQL (ap-south-1)** using Transaction Pooler (`DATABASE_URL`, port 6543) for runtime and Direct (`DIRECT_URL`, port 5432) for migrations.
3. **Email, Push & future SMS providers:**
   - *Recommendation:* **Resend** (production SMTP for Supabase Auth OTP/reset emails + transactional API for app emails, generous free tier, simple domain DKIM/SPF setup). Standard **Web Push (VAPID)** for browser push. **MSG91** or **Exotel** as the future India SMS/WhatsApp provider (note: Indian telecom requires **DLT entity + header + template registration** before sending commercial/transactional SMS in production).
4. **Business details & GST invoice treatment:**
   - *Needed from you:* Legal business name, registered address, state, GSTIN (or confirm unregistered/composition), HSN/SAC defaults, and whether displayed product prices are **GST-inclusive** (recommended default for Indian B2C retail). Until provided, invoices will clearly omit unverified legal/GSTIN fields rather than inventing them.
5. **Source of real product catalogue & media:**
   - *Needed from you:* Will you upload products via the Admin Ops UI, provide a CSV/JSON import, or keep a minimal dev-only seed catalog? (Production DB should contain only real products and genuine licensed media.)
6. **Cancellation cut-off, return windows & shipping charges:**
   - *Recommendation:*
     - Cancellation cut-off: **before shipment** (i.e. allowed in `PLACED`, `CONFIRMED`, `PACKED`).
     - Default return window: **7 days from delivery** for Electronics (replacement/defect) and **7–14 days** for Fashion (configurable per category in DB).
     - Default shipping charge: **Free above ₹1,499**, flat **₹99** below (configurable in DB / zone table).
7. **Existing `app/seller/**` routes:**
   - *Recommendation:* Keep `app/seller/**` intact (do not delete working code), keep `/register/seller` clearly disabled/hidden from public customer navigation during Phase 1 (since seller onboarding is out of scope), and build Phase 1 staff operations under `/admin/**`.
