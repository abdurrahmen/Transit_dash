import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileX, AlertCircle, Clock, Files } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { formatDate } from '@/lib/format/dates';
import { WidgetCard } from './widget-card';

export async function DocumentsQueueWidget() {
  const t = await getTranslations('dashboard.widgets.documents_queue');
  const context = await getContext();
  const canVerify = can(context, 'documents.verify');
  const firmId = context?.firm?.id;

  const supabase = await createClient();

  // 1. Fetch pending & rejected documents
  const { data: docsWithVersions } = await supabase
    .from('documents')
    .select(`
      id,
      file_id,
      client_id,
      current_version_id,
      deleted_at,
      clients (name),
      shipping_files (number),
      document_types (name),
      document_versions!documents_current_version_fkey (
        id,
        status,
        uploaded_at
      )
    `)
    .eq('firm_id', firmId || '')
    .is('deleted_at', null)
    .not('current_version_id', 'is', null);

  let toVerifyCount = 0;
  let rejectedCount = 0;
  interface PendingDoc {
    id: string;
    versionId: string;
    target: string;
    docTypeName: string;
    uploadedAt: string;
    href: string;
  }
  const pendingDocs: PendingDoc[] = [];

  (docsWithVersions || []).forEach((d) => {
    const v = d.document_versions as unknown as { id: string; status: string; uploaded_at: string } | null;
    if (!v) return;

    const client = d.clients as unknown as { name: string } | null;
    const file = d.shipping_files as unknown as { number: string } | null;
    const docType = d.document_types as unknown as { name: string } | null;

    if (v.status === 'pending') {
      toVerifyCount++;
      if (canVerify) {
        pendingDocs.push({
          id: d.id,
          versionId: v.id,
          target: file?.number || client?.name || '—',
          docTypeName: docType?.name || 'Document',
          uploadedAt: v.uploaded_at,
          href: d.file_id ? `/files/${d.file_id}?tab=documents` : `/clients/${d.client_id}?tab=documents`,
        });
      }
    } else if (v.status === 'rejected') {
      rejectedCount++;
    }
  });

  // Sort pending by oldest first and keep 5
  pendingDocs.sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime());
  const oldestFive = pendingDocs.slice(0, 5);

  // 2. Fetch missing count from file_checklist
  const { count: missingCount } = await supabase
    .from('file_checklist')
    .select('file_id', { count: 'exact', head: true })
    .eq('status', 'missing')
    .eq('file_status', 'open');

  const total = toVerifyCount + rejectedCount + (missingCount || 0);

  return (
    <WidgetCard
      title={t('title')}
      icon={<Files className="size-5 text-primary" />}
      viewAllHref="/documents"
      viewAllLabel={t('viewAll')}
    >
      {total === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t('empty')}</p>
      ) : (
        <div className="space-y-4">
          {/* Counters row */}
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/documents?tab=to_verify"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('toVerify')}</span>
                <Clock className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{toVerifyCount}</div>
            </Link>

            <Link
              href="/documents?tab=rejected"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-destructive/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('rejected')}</span>
                <FileX className="size-3 text-destructive" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{rejectedCount}</div>
            </Link>

            <Link
              href="/documents?tab=missing"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-warning/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('missing')}</span>
                <AlertCircle className="size-3 text-warning" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{missingCount || 0}</div>
            </Link>
          </div>

          {/* Oldest 5 waiting for verification (if user can verify) */}
          {canVerify && oldestFive.length > 0 && (
            <div className="pt-2 border-t border-border/50">
              <div className="text-xs font-semibold text-muted-foreground mb-2">
                {t('oldestWaiting')}
              </div>
              <ul className="space-y-1.5 divide-y divide-border/30">
                {oldestFive.map((doc) => (
                  <li key={doc.versionId} className="pt-1.5 first:pt-0">
                    <Link
                      href={doc.href}
                      className="flex items-center justify-between text-xs hover:text-primary transition-colors group"
                    >
                      <div className="truncate pe-2">
                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {doc.target}
                        </span>
                        <span className="text-muted-foreground ms-1.5 font-normal">
                          · {doc.docTypeName}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground shrink-0 font-mono">
                        {formatDate(doc.uploadedAt, 'short')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}
