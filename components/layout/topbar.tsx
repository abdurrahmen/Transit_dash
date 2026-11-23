import { headers, cookies } from 'next/headers';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LanguageSwitch } from './language-switch';
import { ThemeMenu } from './theme-menu';

/**
 * Topbar Component
 * 
 * Server Component that renders the main application topbar.
 * - Height: 56px fixed
 * - Background: bg-card
 * - Border: border-b with border-border color
 * - Layout: flexbox with space-between alignment
 * - Padding: 16px horizontal (using logical properties)
 * - Semantic header element
 * - Breadcrumb navigation at start
 * - Search button in center
 * - User menu placeholder at end
 * 
 * Requirements: 11.3, 11.10, 11.11
 */

interface BreadcrumbItem {
  label: string;
  href?: string;
}

/**
 * Parse pathname into breadcrumb items with internationalized labels
 */
async function getBreadcrumbs(pathname: string): Promise<BreadcrumbItem[]> {
  const t = await getTranslations('breadcrumb');
  
  // Split path and filter empty segments
  const segments = pathname.split('/').filter(Boolean);
  
  // Always start with home
  const breadcrumbs: BreadcrumbItem[] = [
    { label: t('home'), href: '/' }
  ];
  
  // Build breadcrumbs from path segments
  let currentPath = '';
  for (const segment of segments) {
    currentPath += `/${segment}`;
    
    // Check if we have a translation for this segment
    // Use the segment key, or fall back to the segment itself
    let label: string;
    try {
      label = t(segment);
    } catch {
      // If no translation exists, use the segment as-is
      label = segment;
    }
    
    breadcrumbs.push({
      label,
      href: currentPath
    });
  }
  
  return breadcrumbs;
}

interface TopbarProps {
  mobileMenu?: React.ReactNode;
}

export async function Topbar({ mobileMenu }: TopbarProps = {}) {
  let pathname = '/';
  try {
    const headersList = await headers();
    pathname = headersList.get('x-pathname') || '/';
  } catch {
    // Graceful fallback when headers() called outside request context (e.g. tests)
    pathname = '/';
  }

  let locale = 'fr';
  try {
    const cookieStore = await cookies();
    locale = cookieStore.get('locale')?.value || 'fr';
  } catch {
    locale = 'fr';
  }
  
  const breadcrumbs = await getBreadcrumbs(pathname);
  
  return (
    <header
      className="flex h-14 items-center justify-between border-b border-border bg-card px-4"
      aria-label="Application topbar"
    >
      {/* Start: Mobile drawer trigger + Breadcrumb Navigation */}
      <div className="flex items-center gap-2">
        {mobileMenu}
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm">
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1;
              
              return (
                <li key={item.href || item.label} className="flex items-center gap-2">
                  {!isLast && item.href ? (
                    <>
                      <Link
                        href={item.href}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                      <ChevronRight className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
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
      </div>
      
      {/* Center: Search button */}
      <div className="flex items-center">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Search"
          className="text-muted-foreground hover:text-foreground"
        >
          <Search className="size-4" />
        </Button>
      </div>
      
      {/* End: LanguageSwitch + ThemeMenu + User profile placeholder */}
      <div className="flex items-center gap-2">
        <LanguageSwitch currentLocale={locale} />
        <ThemeMenu />
        <Avatar size="sm">
          <AvatarFallback className="bg-primary-subtle text-xs font-semibold text-primary-subtle-foreground">
            TD
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
