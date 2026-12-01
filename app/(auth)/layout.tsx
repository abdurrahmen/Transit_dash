import React from 'react';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { ThemeMenu } from '@/components/layout/theme-menu';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-muted/40 p-4 sm:p-6 lg:p-8">
      <header className="flex items-center justify-between w-full max-w-5xl mx-auto">
        <Logo className="size-8" />
        <div className="flex items-center gap-2">
          <LanguageSwitch currentLocale={locale} />
          <ThemeMenu />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center my-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="text-center text-xs text-muted-foreground py-4">
        Transit DZ · Système de gestion pour commissionnaires en douane agréés
      </footer>
    </div>
  );
}
