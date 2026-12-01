'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

function NavigationProgressBar() {
  const tA11y = useTranslations('a11y');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(false);

  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const safetyTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // When pathname or searchParams change, mark navigation complete
  const prevUrlRef = React.useRef(pathname);
  React.useEffect(() => {
    const currentUrl = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
    if (prevUrlRef.current !== currentUrl) {
      prevUrlRef.current = currentUrl;
      if (isNavigating) {
        setProgress(100);
        const hideTimer = setTimeout(() => {
          setVisible(false);
          setIsNavigating(false);
          setProgress(0);
        }, 200);
        return () => clearTimeout(hideTimer);
      }
    }
  }, [pathname, searchParams, isNavigating]);

  // Global click interception on internal links
  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href) return;

      // Ignore external or non-navigational links
      if (
        href.startsWith('http') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        href.startsWith('#') ||
        target.target === '_blank' ||
        target.hasAttribute('download') ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        e.defaultPrevented
      ) {
        return;
      }

      try {
        const targetUrl = new URL(href, window.location.href);
        const currentUrl = new URL(window.location.href);

        if (
          targetUrl.origin === currentUrl.origin &&
          (targetUrl.pathname !== currentUrl.pathname || targetUrl.search !== currentUrl.search)
        ) {
          setIsNavigating(true);
          setVisible(true);
          setProgress(25);

          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = setInterval(() => {
            setProgress((prev) => {
              if (prev >= 90) return prev;
              const step = Math.max(1, (90 - prev) * 0.18);
              return Math.min(90, prev + step);
            });
          }, 120);

          if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = setTimeout(() => {
            setVisible(false);
            setIsNavigating(false);
            setProgress(0);
            if (timerRef.current) clearInterval(timerRef.current);
          }, 8000);
        }
      } catch {
        // Ignore invalid URLs
      }
    };

    document.addEventListener('click', handleClick, { capture: true });
    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
      if (timerRef.current) clearInterval(timerRef.current);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-label={tA11y('loadingPage')}
      className="fixed inset-x-0 top-0 z-[9999] h-[3px] pointer-events-none bg-transparent"
    >
      <div
        className="absolute start-0 top-0 h-full bg-teal transition-all duration-200 ease-out shadow-[0_0_8px_var(--teal)]"
        style={{
          width: `${progress}%`,
        }}
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <React.Suspense fallback={null}>
      <NavigationProgressBar />
    </React.Suspense>
  );
}
