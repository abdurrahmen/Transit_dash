const BASE_ORIGIN = 'http://localhost';

function hasControlOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127 || code === 92) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a post-auth redirect target to prevent open redirects.
 * Rejects empty values, ASCII control characters (0-31, 127), backslashes,
 * protocol-relative paths, and any URL resolving outside the local origin.
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!next || hasControlOrBackslash(next)) {
    return fallback;
  }

  if (!next.startsWith('/') || next.startsWith('//')) {
    return fallback;
  }

  try {
    const parsed = new URL(next, BASE_ORIGIN);
    if (parsed.origin !== BASE_ORIGIN || parsed.pathname.startsWith('//')) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}
