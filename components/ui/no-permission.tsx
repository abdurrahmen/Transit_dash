import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface NoPermissionProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
}

export function NoPermission({
  title = 'Access Restricted',
  description = 'You do not have the required permissions to view this section. Contact your firm owner or administrator.',
  backHref = '/dashboard',
  backLabel = 'Back to Dashboard',
}: NoPermissionProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-border bg-card">
      <div className="flex items-center justify-center size-14 rounded-full bg-warning-subtle text-warning-subtle-foreground mb-4">
        <ShieldAlert className="size-7" />
      </div>
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground max-w-md">{description}</p>
      <div className="mt-6">
        <Button asChild variant="outline">
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
