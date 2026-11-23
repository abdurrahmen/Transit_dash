import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';

/**
 * Creates a Supabase client for use in the browser.
 * 
 * This client is used in Client Components and handles:
 * - Authentication state management
 * - Real-time subscriptions
 * - Browser-side data fetching
 * 
 * @returns A configured Supabase browser client
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing environment variables: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required.'
    );
  }

  return createBrowserClient<Database>(url, key);
}
