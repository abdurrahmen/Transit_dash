import React from 'react';
import { APP_NAME } from '@/lib/domain/brand';

export function Logo({
  className = 'size-8',
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        className={className}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M7 10H25M16 10V24M10 24H22"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-primary-foreground"
        />
        <circle cx="23" cy="9" r="2.5" className="fill-accent-foreground" />
      </svg>
      {showText && (
        <span className="font-semibold text-lg tracking-tight text-foreground">
          {APP_NAME}
        </span>
      )}
    </div>
  );
}
