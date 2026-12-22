/**
 * Validates and sanitizes internal redirect targets to prevent open redirects.
 * Rejects protocol-relative URLs (//evil.com), backslash tricks (/\evil.com),
 * control characters, and external origins.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = "/"
): string {
  if (!raw || typeof raw !== "string") return fallback;

  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  // Disallow ASCII control chars including CR/LF/TAB
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed, "http://velora.local");
    if (parsed.origin !== "http://velora.local") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
