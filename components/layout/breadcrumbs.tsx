'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';

export function Breadcrumbs() {
  const pathname = usePathname() || '/dashboard';
  const t = useTranslations('breadcrumb');
  const tA11y = useTranslations('a11y');

  const breadcrumbs = buildBreadcrumbs(
    pathname,
    (key) => t.has(key as Parameters<typeof t.has>[0]),
    (key) => t(key as Parameters<typeof t>[0]),
  );

  return (
    <nav aria-label={tA11y('breadcrumb')}>
      <ol className="flex items-center gap-2 text-sm">
        {breadcrumbs.map((item, index) => {
          const isLast = index === breadcrumbs.length - 1;

          return (
            <li
              key={`${item.href || item.label}-${index}`}
              className="flex items-center gap-2"
            >
              {!isLast && item.href ? (
                <>
                  <Link
                    href={item.href}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                  <ChevronRight
                    className="size-4 text-muted-foreground rtl:-scale-x-100"
                    aria-hidden="true"
                  />
                </>
              ) : (
                <span className="font-medium text-foreground">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
