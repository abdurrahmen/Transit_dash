'use server';

import { createClient } from '@/lib/supabase/server';

export interface GlobalSearchFileItem {
  id: string;
  number: string;
  client_name: string;
  goods_description: string;
}

export interface GlobalSearchClientItem {
  id: string;
  name: string;
  nif: string | null;
}

export interface GlobalSearchResult {
  files: GlobalSearchFileItem[];
  clients: GlobalSearchClientItem[];
}

export async function searchGlobalAction(query: string): Promise<GlobalSearchResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { files: [], clients: [] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('search_global', {
    p_q: trimmed,
  });

  if (error || !data) {
    return { files: [], clients: [] };
  }

  const parsed = typeof data === 'string' ? JSON.parse(data) : data;
  return {
    files: Array.isArray(parsed.files) ? parsed.files : [],
    clients: Array.isArray(parsed.clients) ? parsed.clients : [],
  };
}
