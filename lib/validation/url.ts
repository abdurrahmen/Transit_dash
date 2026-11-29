/**
 * URL safety validation to protect against open redirects.
 */
export function safeNextUrl(url: string | null | undefined, fallback = '/dashboard'): string {
  if (!url) return fallback;

  const trimmed = url.trim();

  // Must begin with a single slash, followed by a non-slash character
  if (/^\/[^/\\]/.test(trimmed)) {
    return trimmed;
  }

  return fallback;
}
