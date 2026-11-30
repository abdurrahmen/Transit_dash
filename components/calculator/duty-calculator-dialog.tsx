'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Calculator } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DutyCalculator, type DutyCalculatorProps } from './duty-calculator';

interface DutyCalculatorDialogProps extends DutyCalculatorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DutyCalculatorDialog({
  open,
  onOpenChange,
  initialInvoiceAmount,
  initialCurrency,
  fileNumber,
  clientName,
  goodsDescription,
  firmName,
}: DutyCalculatorDialogProps) {
  const t = useTranslations('calculator');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Calculator className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {t('title')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('subtitle')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-80px)] p-6">
          <DutyCalculator
            initialInvoiceAmount={initialInvoiceAmount}
            initialCurrency={initialCurrency}
            fileNumber={fileNumber}
            clientName={clientName}
            goodsDescription={goodsDescription}
            firmName={firmName}
          />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
