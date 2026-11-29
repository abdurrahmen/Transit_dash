import React from 'react';
import { cn } from '@/lib/utils';

export type StatusVariant = 'success' | 'warning' | 'destructive' | 'info' | 'neutral' | 'teal';

interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusVariant;
  dot?: boolean;
}

const variantStyles: Record<StatusVariant, string> = {
  success: 'bg-success-subtle text-success-subtle-foreground border-transparent',
  warning: 'bg-warning-subtle text-warning-subtle-foreground border-transparent',
  destructive: 'bg-destructive-subtle text-destructive-subtle-foreground border-transparent',
  info: 'bg-primary-subtle text-primary-subtle-foreground border-transparent',
  neutral: 'bg-secondary text-secondary-foreground border-transparent',
  teal: 'bg-teal-subtle text-teal-subtle-foreground border-transparent',
};

const dotColors: Record<StatusVariant, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  info: 'bg-primary',
  neutral: 'bg-muted-foreground',
  teal: 'bg-teal',
};

export function StatusBadge({
  variant = 'neutral',
  dot = false,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('size-1.5 rounded-full shrink-0', dotColors[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
