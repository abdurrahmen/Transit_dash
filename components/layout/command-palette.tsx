'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Search,
  FileText,
  Users,
  FilePlus,
  UserPlus,
  Clock,
  ArrowRight,
  Loader2,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  searchGlobalAction,
  GlobalSearchFileItem,
  GlobalSearchClientItem,
} from '@/app/(app)/actions/search';

export interface RecentItem {
  id: string;
  type: 'file' | 'client' | 'action';
  title: string;
  subtitle?: string;
  href: string;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  canCreateFile?: boolean;
  canCreateClient?: boolean;
}

export function CommandPalette({
  open,
  onOpenChange,
  userId = 'anonymous',
  canCreateFile = false,
  canCreateClient = false,
}: CommandPaletteProps) {
  const router = useRouter();
  const t = useTranslations('search');
  const [query, setQuery] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [files, setFiles] = React.useState<GlobalSearchFileItem[]>([]);
  const [clients, setClients] = React.useState<GlobalSearchClientItem[]>([]);
  const [recentItems, setRecentItems] = React.useState<RecentItem[]>([]);
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  const storageKey = `recent_records_${userId}`;

  // Load recent items safely from localStorage
  React.useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setRecentItems(parsed.slice(0, 5));
          }
        }
      } catch {
        // Safe localStorage fallback
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [open, storageKey]);

  // Save to recent items safely
  const recordRecent = React.useCallback(
    (item: RecentItem) => {
      try {
        const updated = [item, ...recentItems.filter((r) => r.href !== item.href)].slice(0, 5);
        setRecentItems(updated);
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // Safe localStorage fallback
      }
    },
    [recentItems, storageKey]
  );

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setSelectedIndex(0);
    if (!val.trim()) {
      setFiles([]);
      setClients([]);
      setLoading(false);
    } else {
      setLoading(true);
    }
  };

  // Debounce search query by 200ms
  React.useEffect(() => {
    if (!query.trim()) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchGlobalAction(query);
        if (res.ok) {
          setFiles(res.data.files);
          setClients(res.data.clients);
        } else {
          setFiles([]);
          setClients([]);
        }
      } catch {
        setFiles([]);
        setClients([]);
      } finally {
        setLoading(false);
        setSelectedIndex(0);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (item: RecentItem) => {
    recordRecent(item);
    onOpenChange(false);
    handleQueryChange('');
    router.push(item.href);
  };

  // Compile all current actionable items for keyboard navigation
  const allNavigableItems = React.useMemo<RecentItem[]>(() => {
    if (!query.trim()) {
      const items: RecentItem[] = [];
      if (canCreateFile) {
        items.push({
          id: 'action_new_file',
          type: 'action',
          title: t('actions.newFile'),
          href: '/files/new',
        });
      }
      if (canCreateClient) {
        items.push({
          id: 'action_new_client',
          type: 'action',
          title: t('actions.newClient'),
          href: '/clients/new',
        });
      }
      items.push(...recentItems);
      return items;
    }

    const items: RecentItem[] = [];
    files.forEach((f) => {
      items.push({
        id: `file_${f.id}`,
        type: 'file',
        title: f.number,
        subtitle: `${f.client_name} · ${f.goods_description}`,
        href: `/files/${f.id}`,
      });
    });
    clients.forEach((c) => {
      items.push({
        id: `client_${c.id}`,
        type: 'client',
        title: c.name,
        subtitle: c.nif ? `NIF: ${c.nif}` : undefined,
        href: `/clients/${c.id}`,
      });
    });
    return items;
  }, [query, canCreateFile, canCreateClient, recentItems, files, clients, t]);

  // Keyboard navigation inside palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (allNavigableItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % allNavigableItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + allNavigableItems.length) % allNavigableItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = allNavigableItems[selectedIndex];
      if (current) {
        handleSelect(current);
      }
    }
  };

  let globalItemIndex = 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-xl p-0 gap-0 overflow-hidden rounded-xl border shadow-2xl bg-card"
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">{t('dialogTitle')}</DialogTitle>

        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-border/70 h-12">
          <Search className="size-4 text-muted-foreground me-2 shrink-0" />
          <input
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={t('placeholder')}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            autoFocus
          />
          {loading && <Loader2 className="size-4 text-muted-foreground animate-spin ms-2" />}
          {query && !loading && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="p-1 text-muted-foreground hover:text-foreground rounded"
            >
              <X className="size-3.5" />
            </button>
          )}
          <span className="text-[11px] font-mono text-muted-foreground/80 border rounded px-1.5 py-0.5 ms-2">
            ESC
          </span>
        </div>

        {/* Results / Suggestions Container */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-border/30">
          {!query.trim() ? (
            <>
              {/* Quick Actions */}
              {(canCreateFile || canCreateClient) && (
                <div className="p-1">
                  <div className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                    {t('quickActions')}
                  </div>
                  {canCreateFile && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect({
                          id: 'action_new_file',
                          type: 'action',
                          title: t('actions.newFile'),
                          href: '/files/new',
                        })
                      }
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors ${
                        selectedIndex === globalItemIndex++
                          ? 'bg-primary text-primary-foreground font-medium'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <FilePlus className="size-4" />
                      <span>{t('actions.newFile')}</span>
                    </button>
                  )}
                  {canCreateClient && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect({
                          id: 'action_new_client',
                          type: 'action',
                          title: t('actions.newClient'),
                          href: '/clients/new',
                        })
                      }
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors ${
                        selectedIndex === globalItemIndex++
                          ? 'bg-primary text-primary-foreground font-medium'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <UserPlus className="size-4" />
                      <span>{t('actions.newClient')}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Recent searches */}
              {recentItems.length > 0 && (
                <div className="p-1 pt-2">
                  <div className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                    {t('recent')}
                  </div>
                  {recentItems.map((item) => {
                    const isSelected = selectedIndex === globalItemIndex++;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground font-medium'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate pe-2">
                          <Clock className="size-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{item.title}</span>
                          {item.subtitle && (
                            <span className="text-[11px] opacity-70 truncate font-normal">
                              · {item.subtitle}
                            </span>
                          )}
                        </div>
                        <ArrowRight className="size-3 shrink-0 rtl:-scale-x-100 opacity-60" />
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Files Group */}
              {files.length > 0 && (
                <div className="p-1">
                  <div className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                    {t('files')} ({files.length})
                  </div>
                  {files.map((f) => {
                    const isSelected = selectedIndex === globalItemIndex++;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          handleSelect({
                            id: `file_${f.id}`,
                            type: 'file',
                            title: f.number,
                            subtitle: `${f.client_name} · ${f.goods_description}`,
                            href: `/files/${f.id}`,
                          })
                        }
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground font-medium'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate pe-2">
                          <FileText className="size-3.5 shrink-0 opacity-80" />
                          <span className="font-semibold font-mono">{f.number}</span>
                          <span className="text-muted-foreground opacity-90 truncate font-normal">
                            · {f.client_name} - {f.goods_description}
                          </span>
                        </div>
                        <ArrowRight className="size-3 shrink-0 rtl:-scale-x-100 opacity-60" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Clients Group */}
              {clients.length > 0 && (
                <div className="p-1 pt-2">
                  <div className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                    {t('clients')} ({clients.length})
                  </div>
                  {clients.map((c) => {
                    const isSelected = selectedIndex === globalItemIndex++;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          handleSelect({
                            id: `client_${c.id}`,
                            type: 'client',
                            title: c.name,
                            subtitle: c.nif ? `NIF: ${c.nif}` : undefined,
                            href: `/clients/${c.id}`,
                          })
                        }
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground font-medium'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate pe-2">
                          <Users className="size-3.5 shrink-0 opacity-80" />
                          <span className="font-semibold">{c.name}</span>
                          {c.nif && (
                            <span className="text-[11px] opacity-70 font-mono font-normal">
                              (NIF: {c.nif})
                            </span>
                          )}
                        </div>
                        <ArrowRight className="size-3 shrink-0 rtl:-scale-x-100 opacity-60" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* No results */}
              {!loading && files.length === 0 && clients.length === 0 && (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  {t('noResults', { query })}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
