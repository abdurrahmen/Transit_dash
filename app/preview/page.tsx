import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { AppShell } from '@/components/layout/app-shell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format/money';
import { formatDate } from '@/lib/format/dates';
import { formatPhone } from '@/lib/format/phones';
import { formatFileSize } from '@/lib/format/file-sizes';
import { cookies } from 'next/headers';

/**
 * Temporary Preview Route (M0 only).
 * Renders the application shell with mock context before database tables exist.
 * Returns 404 in production mode. Deleted in M1.
 */
export default async function PreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  const cookieStore = await cookies();
  const locale = (cookieStore.get('locale')?.value || 'fr') as 'fr' | 'ar';
  const t = await getTranslations('preview');
  const tCommon = await getTranslations('common');

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('description')}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Theme Demo */}
          <Card className="bg-card text-card-foreground">
            <CardHeader>
              <CardTitle className="text-base font-semibold">{t('lightThemeTitle')}</CardTitle>
              <CardDescription>{t('lightThemeDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex gap-2">
                <Button size="sm">{tCommon('save')}</Button>
                <Button size="sm" variant="outline">{tCommon('cancel')}</Button>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: RTL & i18n Demo */}
          <Card className="bg-card text-card-foreground">
            <CardHeader>
              <CardTitle className="text-base font-semibold">{t('rtlTitle')}</CardTitle>
              <CardDescription>{t('rtlDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Money: </span>
                <span dir="ltr">{formatMoney(1250000, locale)}</span>
              </p>
              <p>
                <span className="font-medium text-foreground">Date: </span>
                <span>{formatDate('2026-11-21', locale, 'long')}</span>
              </p>
              <p>
                <span className="font-medium text-foreground">Phone: </span>
                <span dir="ltr">{formatPhone('+213550123456')}</span>
              </p>
              <p>
                <span className="font-medium text-foreground">File size: </span>
                <span>{formatFileSize(2457600, locale)}</span>
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Responsive Behavior */}
          <Card className="bg-card text-card-foreground">
            <CardHeader>
              <CardTitle className="text-base font-semibold">{t('responsiveTitle')}</CardTitle>
              <CardDescription>{t('responsiveDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Desktop: 248px sidebar rail & topbar. Mobile (&lt;1024px): Collapsible drawer with hamburger menu.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
