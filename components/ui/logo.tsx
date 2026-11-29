import React from 'react';
import Image from 'next/image';
import { APP_NAME } from '@/lib/domain/brand';
import favicon from '@/app/favicon.ico';
import { cn } from '@/lib/utils';

export function Logo({
  className = 'size-8',
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Image
        src={favicon}
        alt={APP_NAME}
        className={cn('rounded-md object-contain', className)}
        width={32}
        height={32}
        priority
      />
      {showText && (
        <span className="font-semibold text-lg tracking-tight text-foreground">
          {APP_NAME}
        </span>
      )}
    </div>
  );
}
