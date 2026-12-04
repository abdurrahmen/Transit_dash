import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/validation/url';
import type { Database } from '@/types/database';

/**
 * Returns true for routes accessible without an authenticated session.
 */
export function isPublicRoute(pathname: string): boolean {
  return (
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/register' ||
    pathname.startsWith('/register/') ||
    pathname === '/forgot-password' ||
    pathname.startsWith('/forgot-password/') ||
    pathname === '/reset-password' ||
    pathname.startsWith('/reset-password/') ||
    pathname === '/invite' ||
    pathname.startsWith('/invite/') ||
    pathname.startsWith('/auth/')
  );
}

/**
 * Updates the Supabase session in the proxy middleware.
 *
 * - Refreshes auth tokens stored in cookies
 * - Verifies JWT claims locally via getClaims()
 * - Redirects signed-out visitors to /login when accessing protected routes
 * - Returns the response object with refreshed cookies
 */
export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Never redirect static assets, Next internal files, or API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|css|js)$/.test(pathname)
  ) {
    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error('Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL');
  }

  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) {
    throw new Error('Missing required environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  }

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Use getClaims() in proxy to validate JWT claims (never getSession on server)
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(!claimsError && claimsData?.claims?.sub);

  if (!isAuthenticated && !isPublicRoute(pathname)) {
    const loginUrl = new URL('/login', request.url);
    const nextPath = request.nextUrl.pathname + request.nextUrl.search;
    if (nextPath !== '/' && nextPath !== '/dashboard') {
      loginUrl.searchParams.set('next', nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Redirect signed-in users away from auth pages to a validated destination
  if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
    const nextParam = request.nextUrl.searchParams.get('next');
    const destination = safeNextPath(nextParam);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return response;
}
