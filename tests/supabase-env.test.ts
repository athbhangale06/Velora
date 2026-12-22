import { afterEach, describe, expect, it } from "vitest";
import { getSupabasePublicEnv, requireSupabasePublicEnv } from "@/lib/supabase/env";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("supabase public env helper", () => {
  it("supports NEXT_PUBLIC_SUPABASE_ANON_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(getSupabasePublicEnv()).toEqual({
      url: "https://demo.supabase.co",
      anonKey: "anon-key",
    });
  });

  it("falls back to NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";

    expect(requireSupabasePublicEnv()).toEqual({
      url: "https://demo.supabase.co",
      anonKey: "publishable-key",
    });
  });

  it("throws when URL or key is missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(() => requireSupabasePublicEnv()).toThrow(/Missing NEXT_PUBLIC_SUPABASE_URL/);
  });
});
