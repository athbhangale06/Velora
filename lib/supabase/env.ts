/**
 * Centralized Supabase public environment variable resolution.
 * Supports both NEXT_PUBLIC_SUPABASE_ANON_KEY (legacy/standard) and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (current Supabase dashboard naming).
 */
export function getSupabasePublicEnv(): {
  url: string | undefined;
  anonKey: string | undefined;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    undefined;

  return { url, anonKey };
}

export function requireSupabasePublicEnv(): { url: string; anonKey: string } {
  const { url, anonKey } = getSupabasePublicEnv();
  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }
  return { url, anonKey };
}
