'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { updateDeclarationNotesAction } from '@/app/(app)/files/actions/declaration';
import { toast } from 'sonner';

interface DeclarationNotesCardProps {
  fileId: string;
  initialNotes: string;
  isOpen: boolean;
  canUpdate: boolean;
}

export function DeclarationNotesCard({
  fileId,
  initialNotes,
  isOpen,
  canUpdate,
}: DeclarationNotesCardProps) {
  const t = useTranslations('declaration.notes');
  const tCommon = useTranslations('common');
  const [notes, setNotes] = React.useState(initialNotes);
  const [notesLoading, setNotesLoading] = React.useState(false);

  const handleSaveNotes = async () => {
    if (!isOpen || !canUpdate) return;
    setNotesLoading(true);
    try {
      const res = await updateDeclarationNotesAction(fileId, { notes });
      if (res.ok) {
        toast.success(tCommon('success'));
      } else {
        toast.error(res.error);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setNotesLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">{t('title')}</CardTitle>
        <span className="text-[11px] text-muted-foreground">{notes.length} / 2000</span>
      </CardHeader>
      <CardContent className="pt-4 space-y-3 text-xs">
        <div className="space-y-1.5">
          <Label htmlFor="decl-notes" className="text-xs text-muted-foreground">
            {t('label')}
          </Label>
          <Textarea
            id="decl-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={!isOpen || !canUpdate || notesLoading}
            placeholder={t('placeholder')}
            rows={4}
            maxLength={2000}
            className="resize-none text-xs"
          />
        </div>

        {isOpen && canUpdate && (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              disabled={notesLoading || notes.trim() === initialNotes.trim()}
              onClick={handleSaveNotes}
              className="text-xs h-8"
            >
              {notesLoading ? '...' : t('saveButton')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
