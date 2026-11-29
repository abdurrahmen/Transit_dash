'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NextStepResult } from '@/lib/domain/next-step';

interface NextStepCardProps {
  step: NextStepResult | null;
  onNavigateTab?: (tab: 'overview' | 'documents' | 'declaration' | 'authorisations' | 'timeline') => void;
  onOpenDialog?: (dialog: 'change_stage' | 'delivery_order' | 'channel' | 'declaration_lodged' | 'close_file') => void;
}

export function NextStepCard({
  step,
  onNavigateTab,
  onOpenDialog,
}: NextStepCardProps) {
  const t = useTranslations('files.nextStep');

  if (!step) {
    return (
      <Card className="border-dashed bg-muted/30">
        <CardContent className="p-4 flex items-center gap-3 text-muted-foreground text-sm">
          <CheckCircle2 className="size-5 text-muted-foreground/60 shrink-0" />
          <span>{t('noActionRequired')}</span>
        </CardContent>
      </Card>
    );
  }

  const handleAction = () => {
    if (step.dialog && onOpenDialog) {
      onOpenDialog(step.dialog);
    } else if (step.tab && onNavigateTab) {
      onNavigateTab(step.tab);
    }
  };

  return (
    <Card className="border-primary/20 bg-primary-subtle/30 shadow-xs">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Compass className="size-4 shrink-0" />
          <span>{t('cardTitle')}</span>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        <div>
          <CardTitle className="text-sm font-medium text-foreground">
            {t(`${step.key}.title`)}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(`${step.key}.description`)}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleAction}
          className="w-full justify-between font-medium text-xs h-8"
        >
          <span>{t(`${step.key}.button`)}</span>
          <ArrowRight className="size-3.5 ms-1 rtl:rotate-180" />
        </Button>
      </CardContent>
    </Card>
  );
}
