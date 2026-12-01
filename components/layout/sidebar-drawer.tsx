'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useDirection } from '@/components/ui/direction';

/**
 * SidebarDrawer Component
 * 
 * Client component that wraps the sidebar in a Sheet (drawer) for mobile viewports.
 * - Triggered by hamburger menu button in topbar
 * - Slides in from start edge (left in LTR, right in RTL)
 * - Overlays content with backdrop
 * - Automatically uses correct side based on text direction
 * 
 * Requirements: 11.9
 */

interface SidebarDrawerProps {
  children: React.ReactNode;
}

export function SidebarDrawer({ children }: SidebarDrawerProps) {
  const tA11y = useTranslations('a11y');
  const [open, setOpen] = React.useState(false);
  const direction = useDirection();
  
  // Determine which side the drawer should slide from based on direction
  const side = direction === 'rtl' ? 'right' : 'left';

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={tA11y('openMenu')}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={side}
        dir={direction}
        style={{ direction }}
        className="w-[248px] p-0"
        showCloseButton={true}
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}
