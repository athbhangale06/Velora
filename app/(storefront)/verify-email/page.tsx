import type { Metadata } from "next";
import { EmailOtpClient } from "@/components/commerce/EmailOtpClient";
import { sanitizeRedirectPath } from "@/lib/redirects";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Sign in or verify your email with a 6-digit one-time code.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string }>;
}) {
  const sp = await searchParams;
  const safeNext = sanitizeRedirectPath(sp.next, "/account");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <EmailOtpClient
        nextPath={safeNext}
        initialEmail={sp.email?.trim() ?? ""}
      />
    </div>
  );
}
