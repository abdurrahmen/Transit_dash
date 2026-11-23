import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

/**
 * Proxy function for Next.js 16 (middleware replacement).
 * 
 * Runs before requests are completed to:
 * - Refresh Supabase auth tokens in cookies
 * - Redirect unauthorized requests
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}
