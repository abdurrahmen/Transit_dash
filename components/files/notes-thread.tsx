'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatRelativeTime } from '@/lib/format';
import type { ActionResult } from '@/lib/errors';

export interface FileNoteItem {
  id: string;
  body: string;
  created_at: string;
  creator_name?: string | null;
  created_by: string;
}

interface NotesThreadProps {
  notes: FileNoteItem[];
  canWrite: boolean;
  isOpen: boolean;
  onAddNote: (body: string) => Promise<ActionResult>;
}

export function NotesThread({
  notes,
  canWrite,
  isOpen,
  onAddNote,
}: NotesThreadProps) {
  const t = useTranslations('files.notes');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';

  const [body, setBody] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const res = await onAddNote(body.trim());
      if (res.ok) {
        setBody('');
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’ajout de la note');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">
          {t('sectionTitle')} ({notes.length})
        </h3>
      </div>

      {/* Composer (if user can write and file is open) */}
      {canWrite && isOpen && (
        <form onSubmit={handleSubmit} className="space-y-2">
          {error && (
            <div className="p-2 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
              {error}
            </div>
          )}
          <Textarea
            value={body}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setBody(e.target.value)}
            placeholder={t('composerPlaceholder')}
            className="text-xs min-h-[64px] resize-y"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={loading || !body.trim()}
              className="text-xs h-7 gap-1"
            >
              <Send className="size-3 rtl:rotate-180" />
              <span>{loading ? tCommon('loading') : t('sendButton')}</span>
            </Button>
          </div>
        </form>
      )}

      {/* Notes list */}
      {notes.length === 0 ? (
        <div className="py-6 border border-dashed rounded-lg text-center text-xs text-muted-foreground">
          {t('noNotes')}
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const initials = (note.creator_name || 'U')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={note.id}
                className="flex items-start gap-2.5 p-2.5 rounded-md bg-muted/40 border text-xs"
              >
                <Avatar className="size-6 shrink-0 mt-0.5">
                  <AvatarFallback className="text-[10px]">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {note.creator_name || 'Collaborateur'}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(note.created_at, locale)}
                    </span>
                  </div>
                  <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {note.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
