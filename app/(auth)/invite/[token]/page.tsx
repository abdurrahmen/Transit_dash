import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InviteAcceptForm } from './invite-accept-form';

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;
  const t = await getTranslations('invite');
  const tRoles = await getTranslations('team.roles');
  const tCommon = await getTranslations('common');

  const supabase = await createClient();
  const { data: preview } = await supabase.rpc('get_invitation_preview', { p_token: token });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!preview || preview.status === 'invalid') {
    return (
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-destructive">{tCommon('error')}</CardTitle>
          <CardDescription>{t('invalid')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">{tCommon('back')}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (preview.status === 'revoked') {
    return (
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle className="text-xl font-bold">{preview.firm_name}</CardTitle>
          <CardDescription className="text-destructive">{t('invalid')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">{tCommon('back')}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (preview.status === 'expired') {
    return (
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle className="text-xl font-bold">{preview.firm_name}</CardTitle>
          <CardDescription className="text-destructive">{t('expired')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">{tCommon('back')}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (preview.status === 'used') {
    return (
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle className="text-xl font-bold">{preview.firm_name}</CardTitle>
          <CardDescription>{t('used')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">{tCommon('back')}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-border">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">
          {t('title', { firmName: preview.firm_name || 'Transit DZ' })}
        </CardTitle>
        <CardDescription>{t('roles')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {preview.role_keys?.map((role) => {
            const roleKey = role as Parameters<typeof tRoles>[0];
            return (
              <Badge key={role} variant="secondary">
                {tRoles.has(roleKey) ? tRoles(roleKey) : role}
              </Badge>
            );
          })}
        </div>

        {!user ? (
          <Alert>
            <AlertDescription>{t('signInToAccept')}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
      <CardFooter className="flex flex-col gap-3">
        {user ? (
          <InviteAcceptForm token={token} />
        ) : (
          <div className="flex flex-col gap-2 w-full">
            <Button asChild className="w-full">
              <Link href={`/login?next=/invite/${token}`}>{t('signInToAccept')}</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href={`/register?next=/invite/${token}`}>{tCommon('next')}</Link>
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
