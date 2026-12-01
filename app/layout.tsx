import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from "next/font/google";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { ThemeProvider } from 'next-themes';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { DirectionProvider } from '@/components/ui/direction';
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-plex-sans",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

import { NavigationProgress } from '@/components/layout/navigation-progress';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: {
    template: '%s · Transit DZ',
    default: 'Transit DZ',
  },
  description: 'Back-office web application for Algerian customs brokers (transitaires)',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Get locale from cookie (default: 'fr')
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);
  
  // Get messages for the current locale
  const messages = await getMessages();
  
  // Determine text direction based on locale
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  
  return (
    <html
      lang={locale}
      dir={dir}
      className={`${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen" dir={dir}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange={false}
        >
          <DirectionProvider dir={dir}>
            <NextIntlClientProvider messages={messages} locale={locale}>
              <NavigationProgress />
              {children}
              <Toaster
                position={locale === 'ar' ? 'bottom-left' : 'bottom-right'}
                visibleToasts={3}
                richColors
              />
            </NextIntlClientProvider>
          </DirectionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
