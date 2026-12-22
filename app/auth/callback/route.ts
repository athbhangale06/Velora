import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { mergeGuestCartIntoUserCart } from "@/lib/cart-server";
import { prisma } from "@/lib/prisma";
import { sanitizeRedirectPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user && data.user.email) {
      const fallbackName =
        typeof data.user.user_metadata?.name === "string" &&
        data.user.user_metadata.name.trim().length > 0
          ? data.user.user_metadata.name.trim()
          : data.user.email.split("@")[0];

      await prisma.profile.upsert({
        where: { id: data.user.id },
        update: { email: data.user.email },
        create: {
          id: data.user.id,
          email: data.user.email,
          name: fallbackName,
          role: Role.CUSTOMER,
        },
      });

      await mergeGuestCartIntoUserCart(data.user.id);
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
