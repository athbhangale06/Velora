# VELORA Phase 1 — Production Deployment Checklist

## 1. Environment Variables (Set in Vercel / Hosting Provider)

Never commit real secret values. Configure the following names:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL (`ap-south-1` recommended)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) — public anon/publishable key
- `NEXT_PUBLIC_SITE_URL` — canonical production origin (e.g. `https://velora.in`)
- `SUPABASE_SERVICE_ROLE_KEY` — **server-only** key for signed Storage uploads and admin bootstrap
- `DATABASE_URL` — Supabase **Transaction Pooler** connection string (port `6543`, `?pgbouncer=true&connection_limit=1`)
- `DIRECT_URL` — Supabase **Direct** connection string (port `5432`) for migrations
- `GUEST_CART_SECRET` — 32+ random hex bytes (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `CRON_SECRET` — 32+ random hex bytes protecting `POST /api/internal/jobs/tick`
- `BOOTSTRAP_ADMIN_EMAIL` & `BOOTSTRAP_ADMIN_PASSWORD` (min 12 chars, remove password env after first bootstrap and rotate on login)
- Optional future providers: `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`

## 2. Database & Migrations (Supabase PostgreSQL)

1. Back up the live database before running any migration.
2. Review and deploy additive migration:
   - `npx prisma migrate deploy`
   - Verify `prisma/migrations/20261222000000_phase1_commerce_ops/migration.sql` applied cleanly.
3. Confirm `pg_trgm` extension is enabled and GIN indexes exist on `Product` (`name`, `brand`, `description`).
4. Confirm **Row Level Security (RLS)** is enabled on **every** public-schema table with zero permissive `anon`/`authenticated` policies.
5. Run `prisma/supabase-storage.sql` to verify the `product-images` bucket limits (5 MB, JPEG/PNG/WebP).
6. Do **not** run `prisma/seed.ts` in production (it refuses when `NODE_ENV=production`).

## 3. Supabase Auth Setup

1. Configure **Site URL** and **Redirect URLs**:
   - `https://<your-domain>/auth/callback`
   - `http://localhost:3000/auth/callback` (dev only)
2. Verify **Google OAuth** client ID/secret and authorized redirect URIs match Supabase.
3. Configure production **SMTP** (recommended: Resend) with SPF/DKIM/DMARC records.
4. Edit the Supabase **Email OTP** template to include `{{ .Token }}` so users receive the **6-digit numeric code** used by `/verify-email`.

## 4. Scheduled Jobs (Cron)

Configure Vercel Cron (or GitHub Actions / external cron) to call:

- `POST https://<your-domain>/api/internal/jobs/tick` every 5 minutes
- Header: `Authorization: Bearer <CRON_SECRET>`

This runs stale 15-minute online-payment hold expiry and notification retries.

## 5. Pre-Launch Verification

- [ ] Run `npx tsc --noEmit` (0 errors)
- [ ] Run `npm run lint` (0 errors)
- [ ] Run `npm test` (all tests passing)
- [ ] Run `npm run build` in a non-sandboxed terminal / CI environment
- [ ] Smoke-test in production preview:
  - [ ] Light / Dark / System theme switching without flash
  - [ ] Guest cart persists on refresh & merges on email OTP / password / Google login
  - [ ] Search autocomplete + paginated `/search` + price sort
  - [ ] Compare tray, max 4 products, incompatible category block
  - [ ] COD checkout creates 1 order on double submit; `/account` shows only own orders
  - [ ] Unauthenticated & non-admin users are blocked from `/admin/**`
  - [ ] Mobile viewport checks (`360px`, `390px`, `768px`, `1024px`, `1440px`) — no horizontal overflow
  - [ ] Measure Core Web Vitals on mobile (targets: LCP < 2.5s, INP < 200ms, CLS < 0.1)

## 6. Business / Legal Readiness

- [ ] Add verified legal business name, registered address, state, and GSTIN (if registered) before enabling GST tax invoices.
- [ ] Review Terms, Privacy, Cancellation cut-off, Return windows, and Shipping fee thresholds.
- [ ] Complete **Indian DLT registration** (entity + header + templates) before enabling live SMS later.
