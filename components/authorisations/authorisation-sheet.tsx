'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { AuthorisationSheetForm } from './authorisation-sheet-form';
import type { AuthorisationSheetProps } from './authorisation-sheet-types';

export type {
  AuthorisationClientOption,
  AuthorisationFileOption,
  AuthorisationDetail,
} from './authorisation-sheet-types';

export function AuthorisationSheet(props: AuthorisationSheetProps) {
  const { open, onOpenChange, authorisation, ...rest } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleClose = () => {
    onOpenChange(false);
    const params = new URLSearchParams(searchParams.toString());
    if (params.has('authorisation')) {
      params.delete('authorisation');
      const newQuery = params.toString();
      router.replace(newQuery ? `${pathname}?${newQuery}` : pathname);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(val) => !val && handleClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[480px] overflow-y-auto p-6">
        {open && (
          <AuthorisationSheetForm
            key={
              authorisation?.id ??
              (props.defaultStatus ? `new-${props.defaultStatus}` : 'new')
            }
            authorisation={authorisation}
            onClose={handleClose}
            {...rest}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
