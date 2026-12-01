import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { buildSearchPattern } from '@/lib/search';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ClientListToolbar } from './client-list-toolbar';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('clients');
  return { title: `${t('title')} · Transit DZ` };
}

interface PageProps {
  searchParams: Promise<{
    q?: string;
    archived?: string;
  }>;
}

export default async function ClientsPage(props: PageProps) {
  const context = await getContext();
  if (!can(context, 'clients.read') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const t = await getTranslations('clients');
  const searchParams = await props.searchParams;
  const q = searchParams.q?.trim();
  const showArchived = searchParams.archived === 'true';

  const supabase = await createClient();
  let query = supabase
    .from('clients')
    .select(
      'id, name, nif, city, archived_at, client_contacts(id, full_name, phone, is_primary)',
    )
    .eq('firm_id', context.firm.id)
    .order('name', { ascending: true });

  if (!showArchived) {
    query = query.is('archived_at', null);
  }

  const searchPattern = buildSearchPattern(q);
  if (searchPattern) {
    // Normalized, escaped search against search_text
    query = query.ilike('search_text', searchPattern);
  }

  const { data: clients, error } = await query;

  const canWrite = can(context, 'clients.write');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canWrite ? (
            <Button asChild>
              <Link href="/clients/new">{t('newClient')}</Link>
            </Button>
          ) : undefined
        }
      />

      <ClientListToolbar />

      {error ? (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          {error.message}
        </div>
      ) : !clients || clients.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          description={t('emptyDescription')}
          action={
            canWrite ? (
              <Button asChild>
                <Link href="/clients/new">{t('newClient')}</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('table.name')}</TableHead>
                <TableHead>{t('table.nif')}</TableHead>
                <TableHead>{t('table.city')}</TableHead>
                <TableHead>{t('table.primaryContact')}</TableHead>
                <TableHead>{t('table.openFiles')}</TableHead>
                <TableHead className="text-end">{t('table.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => {
                const isArchived = Boolean(client.archived_at);
                const contacts = client.client_contacts || [];
                const primaryContact =
                  contacts.find((c) => c.is_primary) || contacts[0];

                return (
                  <TableRow key={client.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/clients/${client.id}`}
                          className="hover:underline text-primary"
                        >
                          {client.name}
                        </Link>
                        {isArchived && (
                          <Badge variant="secondary" className="text-xs">
                            {t('detail.archivedBadge')}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {client.nif ? <bdi>{client.nif}</bdi> : '—'}
                    </TableCell>
                    <TableCell>{client.city || '—'}</TableCell>
                    <TableCell>
                      {primaryContact ? (
                        <div className="text-sm">
                          <div>{primaryContact.full_name}</div>
                          {primaryContact.phone && (
                            <div className="text-xs text-muted-foreground" dir="ltr">
                              {primaryContact.phone}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          {t('table.noContact')}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {t('table.noFiles')}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/clients/${client.id}`}>
                          {t('detail.overviewTab')}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
