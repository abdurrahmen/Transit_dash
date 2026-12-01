'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronsUpDown, Plus, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import type { ActionResult } from '@/lib/errors';

export interface ClientOption {
  id: string;
  name: string;
  nif?: string | null;
  city?: string | null;
  archived_at?: string | null;
}

interface ClientComboboxProps {
  clients: ClientOption[];
  value?: string;
  onSelect: (clientId: string) => void;
  disabled?: boolean;
  canCreateClient?: boolean;
  onCreateClient?: (name: string, nif?: string) => Promise<ActionResult<ClientOption>>;
  placeholder?: string;
}

export function ClientCombobox({
  clients,
  value,
  onSelect,
  disabled = false,
  canCreateClient = false,
  onCreateClient,
  placeholder,
}: ClientComboboxProps) {
  const t = useTranslations('files.form');
  const tCommon = useTranslations('common');
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [newClientName, setNewClientName] = React.useState('');
  const [newClientNif, setNewClientNif] = React.useState('');
  const [isCreating, setIsCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  // Filter out archived clients
  const activeClients = React.useMemo(() => {
    return clients.filter((c) => !c.archived_at);
  }, [clients]);

  // Filter based on search query
  const filteredClients = React.useMemo(() => {
    if (!search.trim()) return activeClients;
    const q = search.toLowerCase();
    return activeClients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nif && c.nif.includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
    );
  }, [activeClients, search]);

  const selectedClient = React.useMemo(() => {
    return clients.find((c) => c.id === value);
  }, [clients, value]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim() || !onCreateClient) return;

    setIsCreating(true);
    setCreateError(null);
    try {
      const res = await onCreateClient(newClientName.trim(), newClientNif.trim() || undefined);
      if (res.ok) {
        onSelect(res.data.id);
        setCreateDialogOpen(false);
        setNewClientName('');
        setNewClientNif('');
        setOpen(false);
      } else {
        setCreateError(res.error);
      }
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between font-normal"
          >
            {selectedClient ? (
              <span className="truncate flex items-center gap-2">
                <span className="font-medium text-foreground">{selectedClient.name}</span>
                {selectedClient.nif && (
                  <span className="text-xs text-muted-foreground font-mono">
                    NIF: {selectedClient.nif}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {placeholder || t('selectClient')}
              </span>
            )}
            <ChevronsUpDown className="ms-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[360px] p-2" align="start">
          <div className="flex items-center border-b px-2 pb-2 mb-2 gap-2">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <Input
              placeholder={t('searchClientPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 border-none focus-visible:ring-0 text-sm p-0"
              autoFocus
            />
          </div>

          <div className="max-h-[220px] overflow-y-auto space-y-1">
            {filteredClients.length === 0 ? (
              <div className="py-4 text-center text-xs text-muted-foreground">
                {t('noClientsFound')}
              </div>
            ) : (
              filteredClients.map((client) => {
                const isSelected = client.id === value;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      onSelect(client.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-sm text-start transition-colors',
                      isSelected
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'hover:bg-accent hover:text-accent-foreground text-foreground'
                    )}
                  >
                    <div className="truncate">
                      <div className="truncate">{client.name}</div>
                      {client.nif && (
                        <div
                          className={cn(
                            'text-xs font-mono',
                            isSelected
                              ? 'text-primary-foreground/80'
                              : 'text-muted-foreground'
                          )}
                        >
                          NIF: {client.nif} {client.city ? `• ${client.city}` : ''}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="size-4 shrink-0 ms-2" />}
                  </button>
                );
              })
            )}
          </div>

          {canCreateClient && onCreateClient && (
            <div className="border-t pt-2 mt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs text-primary font-medium gap-1.5"
                onClick={() => {
                  setCreateDialogOpen(true);
                  setNewClientName(search.trim());
                  setOpen(false);
                }}
              >
                <Plus className="size-3.5" />
                {t('createClientInline')}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {/* Inline Create Client Dialog */}
      {canCreateClient && (
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{t('createClientDialogTitle')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {createError && (
                <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
                  {createError}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="new-client-name">{t('clientNameRequired')}</Label>
                <Input
                  id="new-client-name"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  required
                  placeholder={t('clientNamePlaceholder')}
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-client-nif">{t('clientNifOptional')}</Label>
                <Input
                  id="new-client-nif"
                  value={newClientNif}
                  onChange={(e) => setNewClientNif(e.target.value.replace(/\D/g, ''))}
                  placeholder="000123456789123"
                  className="font-mono"
                />
              </div>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                  disabled={isCreating}
                >
                  {tCommon('cancel')}
                </Button>
                <Button type="submit" disabled={isCreating || !newClientName.trim()}>
                  {isCreating ? tCommon('loading') : tCommon('save')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
