'use client';

import { useTranslations } from 'next-intl';
import { ScrollText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import type { ShippingFileDetail } from './file-detail-types';

interface DeclarationAlcesCardProps {
  file: ShippingFileDetail;
  onOpenAlcesExport?: () => void;
}

export function DeclarationAlcesCard({
  file,
  onOpenAlcesExport,
}: DeclarationAlcesCardProps) {
  const tExport = useTranslations('customsExport');
  const isReady = Boolean(file.client_nif && file.bill_of_lading_no);

  return (
    <Card>
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <ScrollText className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">{tExport('card.title')}</CardTitle>
        </div>
        <StatusBadge variant={isReady ? 'success' : 'warning'} dot>
          {isReady ? tExport('card.statusReady') : tExport('card.statusIncomplete')}
        </StatusBadge>
      </CardHeader>

      <CardContent className="pt-4 text-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-muted/20 p-3.5 rounded-lg border">
          <div className="space-y-1">
            <p className="font-medium text-foreground">{tExport('card.description')}</p>
            <p className="text-muted-foreground text-[11px]">
              {file.declaration_no
                ? `N° Déclaration: ${file.declaration_no}`
                : 'Fichier prêt pour génération avant ou après attribution du numéro ALCES.'}
            </p>
          </div>

          {onOpenAlcesExport && (
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <Button
                type="button"
                size="sm"
                onClick={onOpenAlcesExport}
                className="gap-1.5 h-8 text-xs font-medium flex-1 sm:flex-initial"
              >
                <ScrollText className="size-3.5" />
                <span>{tExport('card.openDialog')}</span>
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
