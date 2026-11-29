'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Languages } from 'lucide-react';

interface LanguageSwitchProps {
  currentLocale: string;
}

/**
 * One-click LanguageSwitch component.
 * Displays the name of the alternate language ('العربية' when in French, 'Français' when in Arabic).
 * Clicking switches the active locale, writes the 'locale' cookie, and refreshes the page.
 */
export function LanguageSwitch({ currentLocale }: LanguageSwitchProps) {
  const router = useRouter();
  const nextLocale = currentLocale === 'ar' ? 'fr' : 'ar';
  const label = currentLocale === 'ar' ? 'Français' : 'العربية';

  const handleToggle = () => {
    // Set locale cookie with 1-year persistence and lax same-site policy
    document.cookie = `locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.dir = nextLocale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = nextLocale;
    window.location.reload();
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleToggle}
      className="flex items-center gap-1.5 px-2.5 text-xs font-medium text-foreground hover:bg-accent"
      aria-label={label}
    >
      <Languages className="size-3.5 text-muted-foreground" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
