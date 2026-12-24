const PRODUCTION_FALLBACK_ORIGIN = "https://velora-sigma-eight.vercel.app";

export function getGoogleOAuthCallbackBaseUrl(
  nodeEnv = process.env.NODE_ENV,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL
): string {
  if (nodeEnv === "development") {
    return "http://localhost:3000";
  }

  if (!siteUrl?.trim()) {
    return PRODUCTION_FALLBACK_ORIGIN;
  }

  try {
    const url = new URL(siteUrl.trim());
    const hostname = url.hostname.toLowerCase();
    const isLocalhost =
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";

    if (url.protocol !== "https:" || isLocalhost) {
      return PRODUCTION_FALLBACK_ORIGIN;
    }

    return url.origin;
  } catch {
    return PRODUCTION_FALLBACK_ORIGIN;
  }
}
