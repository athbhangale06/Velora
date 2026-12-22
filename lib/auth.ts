import "server-only";
import { connection } from "next/server";
import { Role, SellerStatus, type Profile, type SellerProfile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthenticatedProfile = Profile & {
  sellerProfile: SellerProfile | null;
};

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

/**
 * Resolves the current authenticated user from Supabase Auth and loads their
 * authoritative Profile + SellerProfile from PostgreSQL.
 * Never trusts client-supplied roles or JWT claims over the database row.
 */
export async function getCurrentUser(): Promise<AuthenticatedProfile | null> {
  await connection();
  const { url, anonKey } = getSupabasePublicEnv();
  if (!url || !anonKey) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  let profile = await prisma.profile.findUnique({
    where: { id: user.id },
    include: { sellerProfile: true },
  });

  if (!profile) {
    const fallbackName =
      typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim().length > 0
        ? user.user_metadata.name.trim()
        : user.email.split("@")[0];

    profile = await prisma.profile.create({
      data: {
        id: user.id,
        email: user.email,
        name: fallbackName,
        role: Role.CUSTOMER,
      },
      include: { sellerProfile: true },
    });
  }

  return profile;
}

export async function requireUser(): Promise<AuthenticatedProfile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required.", 401);
  }
  return user;
}

export async function requireRole(role: Role): Promise<AuthenticatedProfile> {
  const user = await requireUser();
  if (user.role !== role) {
    throw new AuthError("You do not have permission to perform this action.", 403);
  }
  return user;
}

export async function requireApprovedSeller(): Promise<
  AuthenticatedProfile & { sellerProfile: SellerProfile }
> {
  const user = await requireUser();
  if (user.role !== Role.SELLER && user.role !== Role.ADMIN) {
    throw new AuthError("Seller access required.", 403);
  }
  if (!user.sellerProfile) {
    throw new AuthError("Seller profile not found.", 403);
  }
  if (user.sellerProfile.status !== SellerStatus.APPROVED) {
    throw new AuthError(
      `Seller account is ${user.sellerProfile.status.toLowerCase()}.`,
      403
    );
  }
  return user as AuthenticatedProfile & { sellerProfile: SellerProfile };
}

export async function requireAdmin(): Promise<AuthenticatedProfile> {
  return requireRole(Role.ADMIN);
}
