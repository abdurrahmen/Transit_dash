import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

/**
 * Creates a Supabase client for use in Server Components and Server Actions.
 * 
 * This client:
 * - Reads and writes cookies for session management
 * - Must be created fresh for each request (never cached in module scope)
 * - Wraps cookie writes in try-catch for Server Component compatibility
 * 
 * Usage:
 * ```typescript
 * const supabase = await createClient();
 * const { data, error } = await supabase.from('table').select();
 * ```
 * 
 * @returns A configured Supabase server client
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components cannot set cookies
            // Cookie will be set on next client-side navigation
          }
        },
      },
    }
  );
}
