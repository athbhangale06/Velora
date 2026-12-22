# VELORA Phase 1 — Codebase Audit

**Date:** 2026-12-22
**Branch / Base commit:** `0a57c35` (Initial commit from Create Next App, with extensive uncommitted working-tree files)
**Stack detected:** Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`, TypeScript `^5` (`strict: true`), Tailwind CSS `4.3.3`, Prisma `6.19.3` (PostgreSQL), Supabase (`@supabase/ssr` `0.12.7`, `@supabase/supabase-js` `2.120.1`), Zod `4.6.7`, Lucide React `1.94.0`, Vitest `3.2.7`.

> **Important:** Per the Phase 1 brief, no application code was modified during this audit. Only `docs/audit.md`, `docs/plan.md`, and `docs/progress.md` were created.

---

## 1. Executive Summary

VELORA already has a clean visual foundation, a multi-vendor-ready Prisma core schema (separating `Product`, `ProductVariant`, and `Listing`), real Supabase Auth helpers (including Google OAuth), and server-backed cart/wishlist/seller actions. However, it is currently a **mixed live-DB + demo prototype** with several **critical security and runtime defects** that must be fixed before building new features:

1. **Unprotected Admin Portal (Critical Security):** `app/admin/layout.tsx` and the admin pages (`app/admin/page.tsx`, `orders/page.tsx`, `customers/page.tsx`, `moderation/page.tsx`, `seller-approvals/page.tsx`, `categories/page.tsx`) perform **no server-side authorization check** (`requireAdmin()`). They only rely on `proxy.ts`, which itself is broken under the current `.env.local` key naming.
2. **Supabase Env Key Mismatch (Critical Runtime Bug):** `.env.local` defines `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, not `NEXT_PUBLIC_SUPABASE_ANON_KEY`. While `lib/supabase/server.ts` and `lib/supabase/client.ts` fall back across both names, `lib/auth.ts` (line 27) and `proxy.ts` (line 18) check **only** `NEXT_PUBLIC_SUPABASE_ANON_KEY`. As a result, `getCurrentUser()` always returns `null` and `proxy.ts` skips auth checks entirely.
3. **Nested Duplicate Starter App (`velora/`):** A full Supabase Next.js starter template with its own `node_modules` and `.next` sits inside `d:\Project\ecommerce\velora\velora\`. It breaks both `npx tsc --noEmit` and `npm run lint` (`eslint.config.mjs` and `tsconfig.json` do not exclude it).
4. **Simulated Checkout & Exposed Customer Data:** `components/commerce/CheckoutClient.tsx` runs a `window.setTimeout` demo flow with fake `UPI`/`Card`/`COD` options and clears React cart state without persisting an order or touching the DB cart. `app/(storefront)/account/page.tsx` renders hardcoded fake customer data (`Rohan Deshmukh`, `rohan.d@example.in`) alongside real `getOrders()` results with no auth check.
5. **Broken Typecheck, Lint, Build, and Missing Tests:** `app/admin/orders/page.tsx` passes `initialOrders` to `SellerOrdersClient` (which expects `initialItems`). Vitest is installed but zero test files exist.

---

## 2. Diagnostic Command Results

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Type check | `npx tsc --noEmit` | **Failed (exit 1)** | 1 real app error: `app/admin/orders/page.tsx(17,27)` (`initialOrders` does not exist on `SellerOrdersClient`). Many errors caused by nested `velora/` starter app being matched by `tsconfig.json` (`**/*.tsx`) and `.next/types/validator.ts`. |
| Lint | `npm run lint` | **Failed (exit 1)** | Crashes in `velora/node_modules/eslint-config-next/index.js` (`@rushstack/eslint-patch`). `eslint.config.mjs` does not ignore `velora/**`. |
| Tests | `npm test` (`vitest run`) | **Failed (exit 1)** | `No test files found, exiting with code 1`. No `vitest.config.*` and no `*.test.*` / `*.spec.*` files exist. |
| Production build | `npm run build` | **Failed / Environment-blocked** | Turbopack failed with `os error 5` (Access denied) while attempting to create a Windows junction point at `.next\node_modules\@prisma\client-*`. Could not verify full production compilation inside the current Windows sandbox. |

---

## 3. Environment Variable Audit (Names Only)

Values were never read or printed. Comparison between `.env.example`, `.env.local`, and source code:

| Variable Name | In `.env.example` | In `.env.local` | Status / Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | Yes | Used by Prisma runtime (`prisma/schema.prisma`). |
| `DIRECT_URL` | Yes | Yes | Used by Prisma migrations (`prisma/schema.prisma`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes | Used by Supabase clients, `lib/auth.ts`, `proxy.ts`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | **No** | Required by `lib/auth.ts` and `proxy.ts` — causes auth bypass / always-null user. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **No** | Yes | Supported as fallback in `lib/supabase/server.ts` and `client.ts`, ignored by `lib/auth.ts` and `proxy.ts`. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Yes | Used for auth email/OAuth redirect URLs. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **No** | Needed for `lib/supabase/admin.ts` (signed upload URLs, admin scripts). Not verified against live Supabase. |
| `GUEST_CART_SECRET` | Yes | **No** | `lib/cart-server.ts` throws in production if missing/short; uses hardcoded dev fallback otherwise. |
| `BOOTSTRAP_ADMIN_EMAIL` | Yes | **No** | Required by `prisma/bootstrap-admin.ts`. |
| `BOOTSTRAP_ADMIN_PASSWORD` | No | No | Optional in `prisma/bootstrap-admin.ts` (falls back to hardcoded string `"VeloraAdmin!ChangeMe2026"` — should be removed or required via prompt/env). |
| `USE_FIXTURES` | Commented out | No | Unused in inspected code. |

---

## 4. What Works, Partly Works, Is Broken, or Is Missing

### Works (preserve and build upon)
- **Prisma core multi-vendor schema** (`prisma/schema.prisma`): Clean separation of `Product`, `ProductVariant`, `ProductImage`, and `Listing` (with integer paise pricing `pricePaise`, `compareAtPaise`).
- **RLS + CHECK constraints migration** (`prisma/migrations/20261220000001_constraints_rls_storage/migration.sql`): Domain CHECK constraints (`stock >= 0`, `pricePaise > 0`, `compareAtPaise >= pricePaise`, `rating 1..5`), `pg_trgm` extension + GIN indexes on `Product.name`, `brand`, `description`, and RLS enabled on all 16 public tables with no permissive `anon`/`authenticated` policies.
- **Storage bucket SQL** (`prisma/supabase-storage.sql`) and **signed upload URL route** (`app/api/seller/upload-url/route.ts`): Validates MIME (`jpeg/png/webp`), size (5 MB), image count cap (6), and seller ownership server-side.
- **Seller Portal layout auth** (`app/seller/layout.tsx`) and `lib/actions/seller.ts`: Properly enforces `requireApprovedSeller()` on server pages and mutations, checks state transitions for `OrderItem.fulfilmentStatus`.
- **Admin Server Actions** (`lib/actions/admin.ts`): Properly enforce `requireAdmin()` and write `AuditLog` rows inside Prisma transactions.
- **Google OAuth sign-in button** (`components/commerce/AuthFormClient.tsx`) + callback handler (`app/auth/callback/route.ts`): Uses `supabase.auth.signInWithOAuth` and `exchangeCodeForSession` with `Profile` upsert.
- **Core UI tokens & design primitives** (`app/globals.css`, `components/ui/Badge.tsx`, `Button.tsx`, `EmptyState.tsx`, `Input.tsx`, `ProductImage.tsx`): Restrained warm-ivory/charcoal/emerald palette, Lucide icons, `prefers-reduced-motion` support, focus-visible ring.

### Partly Works / Incomplete
- **Guest & Auth Cart** (`lib/cart-server.ts`, `lib/actions/cart.ts`, `lib/store.tsx`):
  - Signed `httpOnly` cookie + DB-backed guest cart is a solid design.
  - **Gaps:** `mergeGuestCartIntoUserCart` does not return adjustment notices to the UI; `app/auth/callback/route.ts` does **not** merge guest cart on Google OAuth callback; `updateCartQuantityAction` and `removeFromCartAction` match by `listingId` only (ignoring `variantId`); `addToCartAction` does not verify `variantId` belongs to `listing.productId`; `clearCart()` in `lib/store.tsx` only clears React state, not DB rows.
- **Wishlist** (`lib/actions/wishlist.ts`, `app/(storefront)/wishlist/page.tsx`, `lib/store.tsx`):
  - Single wishlist works in `localStorage` for guests and DB for signed-in users.
  - **Gaps:** `Wishlist.profileId` is `@unique` (1:1), preventing **multiple named wishlists**. Wishlist page loads all products via `getProducts()` instead of fetching only wishlisted items.
- **Product Comparison** (`components/product/CompareClient.tsx`, `lib/store.tsx`):
  - Max 4 items enforced in `localStorage`, highlights spec differences on `/compare`.
  - **Gaps:** Does **not** block incompatible categories; no Compare button on `ProductCard` (`components/product/ProductCard.tsx`); no floating compare tray across pages; `/compare` loads all products via props instead of fetching by compared IDs; does not mark missing category-specific specs cleanly as unavailable.
- **Search & Discovery** (`services/catalog.ts`):
  - Uses Prisma `contains` (`ILIKE`) instead of PostgreSQL full-text (`tsvector`) + trigram (`pg_trgm` similarity) search.
  - Does not search SKU or model.
  - **Pagination bug:** `price-asc` and `price-desc` sorting happens **in memory after `skip`/`take`**, producing incorrect results across pages.
  - No autocomplete endpoint, no specification facet filtering, no total count / pagination metadata returned.
  - Calls `await connection()` on every catalog query, disabling caching opportunities.
- **Navigation & Theme** (`components/layout/HeaderClient.tsx`, `app/globals.css`, `app/layout.tsx`):
  - Missing **Light / Dark / System** theme switcher and dark theme CSS tokens.
  - Account icon links directly to `/account` instead of an account dropdown with Sign In / Register / Google / Account options.
  - Mobile drawer still labels Seller Portal as `(Demo)`.

### Broken / Critical Security Issues
1. **Unprotected Admin Routes:** `app/admin/layout.tsx` and all pages under `app/admin/**` lack `requireAdmin()` checks. Calling `getOrders()` / `getCustomers()` directly in Server Components exposes real customer PII, emails, addresses, and orders if `proxy.ts` is bypassed or misconfigured.
2. **`NEXT_PUBLIC_SUPABASE_ANON_KEY` vs `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`:** `lib/auth.ts` and `proxy.ts` ignore `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, breaking session recognition and route protection against the current `.env.local`.
3. **Open Redirect Risk:** `lib/actions/auth.ts` (`loginAction`), `app/auth/callback/route.ts`, and `components/commerce/AuthFormClient.tsx` validate redirects with `next.startsWith("/")`, which allows protocol-relative redirects like `//evil.com`. Must enforce `next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")`.
4. **Type Error in Admin Orders:** `app/admin/orders/page.tsx` passes `initialOrders={orders}` to `SellerOrdersClient`, whose prop is `initialItems: SellerOrderItemRow[]`.
5. **PostgreSQL `NULL != NULL` Unique Constraint Trap:** `Listing` (`@@unique([sellerId, productId, variantId])`) and `CartItem` (`@@unique([cartId, listingId, variantId])`) allow duplicate rows when `variantId` is `NULL` in PostgreSQL unless `NULLS NOT DISTINCT` (Postgres 15+) or non-null `variantId` is enforced.
6. **Hardcoded Demo Data / Fake Account UI:**
   - `app/(storefront)/account/page.tsx` displays hardcoded `"Rohan Deshmukh"` / `"rohan.d@example.in"` and unauthenticated `orders.slice(0, 2)`.
   - `components/commerce/CheckoutClient.tsx` is a fake `setTimeout` checkout offering `UPI`, `Card`, `COD`.
   - `data/` (`categories.ts`, `content.ts`, `orders.ts`, `products.ts`, `reviews.ts`, `sellers.ts`) holds fixture data imported by `prisma/seed.ts`. Runtime UI is mostly off `@/data/`, but `ProductCard.tsx` and `ProductDetailClient.tsx` still contain `isDemoData` heuristics (`/^prod-\d+$/`).
   - `prisma/seed.ts` and `prisma/bootstrap-admin.ts` contain hardcoded password literals (`"VeloraDemoUser!2026"`, `"VeloraAdmin!ChangeMe2026"`).
7. **Unbounded In-Memory Rate Limiter:** `lib/rate-limit.ts` stores buckets in a process-local `Map` with no pruning/eviction and no cross-instance backing. It also trusts the first `x-forwarded-for` header blindly without proxy validation notes.
8. **Role Escalation Surface on Registration:** `lib/actions/auth.ts` `registerSellerAction` sets `Profile.role = Role.SELLER` immediately (though `SellerProfile.status = PENDING`). In Phase 1 (where seller onboarding is out of scope), public seller registration should be clearly gated or deferred so new accounts default strictly to `CUSTOMER`.

### Missing Phase 1 Features (Not Yet Built)
- **Auth:** Passwordless **email OTP code** sign-in/verification (not magic link), `/verify-email` route, resend cooldown, OTP rate limiting, account-linking guidance for multi-method emails.
- **Wishlists:** Multiple named wishlists (create, rename, remove, move to cart, current price & availability).
- **Checkout & Orders (Real):** Server-recalculated COD checkout, idempotent order creation, multiple saved `Address` CRUD with Indian PIN validation, real order history/details/invoices/reorder, enforced order state machine (`Placed`, `Confirmed`, `Packed`, `Shipped`, `Out for Delivery`, `Delivered`, `Cancelled`, `Failed`, `Returned`), separate `paymentStatus`, `returnStatus`, `refundStatus`.
- **Inventory Engine:** Split `stock` into `onHand` and `reserved` (`available = onHand - reserved`), atomic locking/conditional updates, `InventoryReservation` (15-min TTL for future online payments), `StockMovement` audit history, inspection-gated return restocking.
- **Returns & Shipping:** Category-configurable return policies, `ReturnRequest` lifecycle with eligibility check, optional images, `Shipment` model & `ShippingProvider` interface (Shiprocket-ready), PIN serviceability/charge calculation.
- **Media:** Product videos and GLB/GLTF 3D assets (on-demand lazy loading with fallbacks).
- **Reviews:** Delivered-order buyer gating, 1–5 rating, text, optional photos, edit/delete, reporting, moderation workflow with internal history.
- **Notifications:** Central notification service with delivery status, retries, in-app + email + Web Push, SMS/WhatsApp interfaces, per-category/channel preferences & marketing consent/unsubscribe.
- **Support:** Help centre, FAQs, ticket system (`Open`, `In Progress`, `Waiting for Customer`, `Resolved`) with unique ticket IDs and email updates.
- **Admin Ops UI:** Real role-protected staff tools for products/stock/media, orders/shipments, returns/refunds, review moderation, support replies.
- **Scheduled / Background Work:** Reservation expiry sweep, notification retry queue.

---

## 5. Duplication, Overcomplication & Structure Notes

- **`velora/` nested directory:** Complete leftover Supabase starter project duplicating config, `app/`, `components/`, `node_modules/`, and `.next/`. Must be removed (after your confirmation) or archived outside the repo root.
- **Two parallel seller/admin concepts:** Seller portal routes (`app/seller/**`) already exist and work for seller ops, while Phase 1 puts seller onboarding/dashboard/commissions **out of scope** and focuses on a small role-protected **admin** ops area. We should preserve `app/seller/**` working code (no unapproved deletion) and make `/admin` the primary Phase 1 operations hub.
- **Dual Supabase env key handling:** Fragmented across `lib/auth.ts`, `proxy.ts`, `lib/supabase/server.ts`, `lib/supabase/client.ts`. Should be centralized in one small helper `lib/supabase/env.ts`.
- **Validation library version note:** `package.json` uses Zod `^4.6.7`. Keep Zod v4 APIs consistent (`issue.path` is `PropertyKey[]`, etc.) and verify before writing new schemas.

---

## 6. Could Not Verify During Audit

1. **Live database connectivity & applied migrations:** Did not connect to the remote Supabase PostgreSQL instance or inspect live row counts/data.
2. **Supabase Auth provider configuration:** Could not verify Google OAuth client ID/secret, authorized redirect URLs, or SMTP/OTP template settings in the Supabase dashboard.
3. **Full `next build` output:** Blocked inside Windows sandbox by Turbopack junction point creation (`os error 5` on `@prisma/client`). Needs to be re-run in a shell with symlink/junction permissions or outside the sandbox.
4. **Runtime browser rendering / Core Web Vitals (LCP/INP/CLS):** Not yet measured; scheduled for M2 (baseline) and M6 (release readiness).
