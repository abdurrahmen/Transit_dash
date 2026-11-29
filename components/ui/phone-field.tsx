'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface PhoneFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const PhoneField = React.forwardRef<HTMLInputElement, PhoneFieldProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="relative">
        <Input
          type="tel"
          ref={ref}
          dir="ltr"
          placeholder="0550 12 34 56"
          className={cn(
            'text-start',
            error && 'border-destructive focus-visible:ring-destructive',
            className
          )}
          {...props}
        />
      </div>
    );
  }
);

PhoneField.displayName = 'PhoneField';
