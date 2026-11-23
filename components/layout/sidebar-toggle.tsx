'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDirection } from '@/components/ui/direction';

/**
 * SidebarToggle Component
 * 
 * Client component for sidebar collapse/expand functionality.
 * - Displays ChevronLeft when expanded (LTR) / ChevronRight when expanded (RTL)
 * - Displays ChevronRight when collapsed (LTR) / ChevronLeft when collapsed (RTL)
 * - On click: toggles 'sidebar-collapsed' cookie and refreshes router
 * - Uses useDirection hook to detect RTL/LTR mode
 * 
 * Requirements: 11.5
 */

interface SidebarToggleProps {
  isCollapsed: boolean;
}

export function SidebarToggle({ isCollapsed }: SidebarToggleProps) {
  const router = useRouter();
  const direction = useDirection();
  const isRTL = direction === 'rtl';

  const handleToggle = () => {
    // Set cookie to opposite of current state
    const newState = !isCollapsed;
    document.cookie = `sidebar-collapsed=${newState}; path=/; max-age=31536000; samesite=lax`;
    
    // Refresh router to trigger server component re-render with new cookie
    router.refresh();
  };

  // Determine which icon to show based on collapse state and direction
  // LTR: ChevronLeft when expanded, ChevronRight when collapsed
  // RTL: ChevronRight when expanded, ChevronLeft when collapsed
  const Icon = isRTL 
    ? (isCollapsed ? ChevronLeft : ChevronRight)
    : (isCollapsed ? ChevronRight : ChevronLeft);

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className="size-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!isCollapsed}
    >
      <Icon className="size-4" />
    </Button>
  );
}
