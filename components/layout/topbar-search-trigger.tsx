'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CommandPalette } from './command-palette';

interface TopbarSearchTriggerProps {
  userId?: string;
  canCreateFile?: boolean;
  canCreateClient?: boolean;
  label?: string;
}

export function TopbarSearchTrigger({
  userId,
  canCreateFile,
  canCreateClient,
  label = 'Rechercher...',
}: TopbarSearchTriggerProps) {
  const [open, setOpen] = React.useState(false);

  // Global Ctrl+K / Cmd+K listener
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-2 border-border/80 hidden sm:flex items-center"
      >
        <Search className="size-3.5" />
        <span className="inline-block">{label}</span>
        <kbd className="pointer-events-none inline-flex h-4 select-none items-center gap-1 rounded bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground ms-1">
          <span className="text-[10px]">⌘</span>K
        </kbd>
      </Button>

      {/* Mobile search icon only */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        className="size-8 text-muted-foreground hover:text-foreground sm:hidden"
        aria-label={label}
      >
        <Search className="size-4" />
      </Button>

      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        userId={userId}
        canCreateFile={canCreateFile}
        canCreateClient={canCreateClient}
      />
    </>
  );
}
