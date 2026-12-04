'use server';

import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';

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

export async function searchGlobalAction(
  query: string,
): Promise<ActionResult<GlobalSearchResult>> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { ok: true, data: { files: [], clients: [] } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('search_global', {
    p_q: trimmed,
  });

  if (error) {
    const t = await getTranslations();
    return {
      ok: false,
      error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]),
    };
  }

  if (!data) {
    return { ok: true, data: { files: [], clients: [] } };
  }

  const parsed = typeof data === 'string' ? JSON.parse(data) : data;
  return {
    ok: true,
    data: {
      files: Array.isArray(parsed.files) ? parsed.files : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    },
  };
}
