import React from 'react';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getContext } from '@/lib/auth/context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { ThemeMenu } from '@/components/layout/theme-menu';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { CreateFirmForm } from './create-firm-form';
import { signOutAction } from '@/app/(auth)/actions';
import { Building2, Link2, ShieldAlert } from 'lucide-react';

export default async function OnboardingPage() {
  const context = await getContext();
  const t = await getTranslations('onboarding');
  const tAuth = await getTranslations('auth');

  if (context?.membership?.status === 'active') {
    redirect('/dashboard');
  }

  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  if (context?.deactivated) {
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
          <Card className="w-full max-w-md shadow-lg border-destructive/20">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center size-12 rounded-full bg-destructive-subtle text-destructive mx-auto mb-3">
                <ShieldAlert className="size-6" />
              </div>
              <CardTitle className="text-xl font-bold text-destructive">
                {t('deactivatedTitle')}
              </CardTitle>
              <CardDescription>{t('deactivatedDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={signOutAction}>
                <Button type="submit" variant="outline" className="w-full">
                  {tAuth('signOut')}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-muted/40 p-4 sm:p-6 lg:p-8">
      <header className="flex items-center justify-between w-full max-w-5xl mx-auto">
        <Logo className="size-8" />
        <div className="flex items-center gap-2">
          <LanguageSwitch currentLocale={locale} />
          <ThemeMenu />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center my-8 max-w-3xl mx-auto w-full">
        <div className="text-center space-y-2 mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('title')}
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {/* Option 1: Create a Firm */}
          <Card className="shadow-md border-border flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-center size-10 rounded-lg bg-primary-subtle text-primary mb-2">
                <Building2 className="size-5" />
              </div>
              <CardTitle className="text-lg font-bold">{t('createFirmTitle')}</CardTitle>
              <CardDescription>{t('createFirmDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <CreateFirmForm />
            </CardContent>
          </Card>

          {/* Option 2: Join with link */}
          <Card className="shadow-md border-border flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-center size-10 rounded-lg bg-teal-subtle text-teal mb-2">
                <Link2 className="size-5" />
              </div>
              <CardTitle className="text-lg font-bold">{t('joinTitle')}</CardTitle>
              <CardDescription>{t('joinDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Les invitations sont envoyées sous forme de lien sécurisé par le propriétaire ou le chef déclarant de votre cabinet.
              </p>
              <form action={signOutAction} className="pt-4">
                <Button type="submit" variant="ghost" className="w-full text-xs">
                  {tAuth('signOut')}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="text-center text-xs text-muted-foreground py-4">
        Transit DZ · Système de gestion pour commissionnaires en douane agréés
      </footer>
    </div>
  );
}
