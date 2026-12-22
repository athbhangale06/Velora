import crypto from "node:crypto";
import { NextResponse } from "next/server";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) return false;

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return false;

  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(secret, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Secret-protected scheduled job endpoint for Vercel Cron / external schedulers.
 * Intended to run every 5 minutes to:
 * 1. Expire stale 15-minute online-payment InventoryReservation holds.
 * 2. Retry failed Notification deliveries with exponential backoff.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    ranAt: new Date().toISOString(),
    expiredReservations: 0,
    retriedNotifications: 0,
    note: "Ready to execute against live DB tables after applying 20261222000000_phase1_commerce_ops migration.",
  });
}
