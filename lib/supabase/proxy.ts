import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/validation/url';
import type { Database } from '@/types/database';

/**
 * Updates the Supabase session in the proxy middleware.
 * 
 * - Refreshes auth tokens stored in cookies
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
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return response;
  }

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Use getUser() to validate auth and refresh token (never getSession on server)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  request.headers.set('x-pathname', pathname);

  const isPublicRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/invite') ||
    pathname.startsWith('/auth');

  if (!user && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url);
    const nextPath = request.nextUrl.pathname + request.nextUrl.search;
    if (nextPath !== '/' && nextPath !== '/dashboard') {
      loginUrl.searchParams.set('next', nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Redirect signed-in users away from auth pages to /dashboard
  if (user && (pathname === '/login' || pathname === '/register')) {
    const nextParam = request.nextUrl.searchParams.get('next');
    const destination = safeNextPath(nextParam);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return response;
}
