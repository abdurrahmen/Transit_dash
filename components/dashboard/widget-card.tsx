import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface WidgetCardProps {
  title: string;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  viewAllHref?: string;
  viewAllLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export function WidgetCard({
  title,
  icon,
  headerAction,
  viewAllHref,
  viewAllLabel = 'Voir tout',
  className,
  children,
}: WidgetCardProps) {
  return (
    <Card className={cn('flex flex-col justify-between border-border shadow-xs', className)}>
      <div>
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              {icon}
              <span>{title}</span>
            </CardTitle>
            {headerAction}
          </div>
        </CardHeader>
        <CardContent className="pt-4">{children}</CardContent>
      </div>

      {viewAllHref && (
        <CardFooter className="pt-2 pb-3 border-t border-border/50">
          <Button asChild variant="ghost" size="sm" className="w-full justify-between text-xs text-muted-foreground hover:text-foreground">
            <Link href={viewAllHref}>
              <span>{viewAllLabel}</span>
              <ArrowRight className="size-3.5 rtl:-scale-x-100" />
            </Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export function WidgetSkeleton({ className, isWide }: { className?: string; isWide?: boolean }) {
  return (
    <Card className={cn('flex flex-col justify-between border-border shadow-xs p-6 space-y-4', isWide && 'md:col-span-2', className)}>
      <div className="flex items-center justify-between">
        <div className="h-5 w-36 bg-muted animate-pulse rounded" />
        <div className="h-4 w-12 bg-muted animate-pulse rounded" />
      </div>
      <div className="space-y-3 pt-2">
        <div className="h-4 w-full bg-muted animate-pulse rounded" />
        <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
        <div className="h-4 w-5/6 bg-muted animate-pulse rounded" />
      </div>
      <div className="h-8 w-full bg-muted/60 animate-pulse rounded pt-2" />
    </Card>
  );
}
