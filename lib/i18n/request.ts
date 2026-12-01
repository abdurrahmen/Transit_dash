import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  return {
    locale,
    messages: (await import(`@/messages/${locale}.json`)).default,
    onError: (error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('i18n error:', error);
      }
    },
    getMessageFallback: ({ key }) => key,
  };
});
