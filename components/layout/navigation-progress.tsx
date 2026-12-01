'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

function NavigationProgressBar() {
  const tA11y = useTranslations('a11y');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl =
    pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');

  const [navState, setNavState] = React.useState<{
    startedFromUrl: string | null;
    progress: number;
  }>({ startedFromUrl: null, progress: 0 });

  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentUrlRef = React.useRef(currentUrl);

  React.useEffect(() => {
    currentUrlRef.current = currentUrl;
  }, [currentUrl]);

  const isFinished =
    navState.startedFromUrl !== null && navState.startedFromUrl !== currentUrl;
  const visible = navState.startedFromUrl !== null;
  const displayedProgress = isFinished ? 100 : navState.progress;

  // When navigation reaches the new URL, complete and hide after the transition
  React.useEffect(() => {
    if (!isFinished) return;
    if (timerRef.current) clearInterval(timerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    const hideTimer = setTimeout(() => {
      setNavState({ startedFromUrl: null, progress: 0 });
    }, 200);
    return () => clearTimeout(hideTimer);
  }, [isFinished]);

  // Global click interception on internal links
  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href) return;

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
        const locationUrl = new URL(window.location.href);

        if (
          targetUrl.origin === locationUrl.origin &&
          (targetUrl.pathname !== locationUrl.pathname ||
            targetUrl.search !== locationUrl.search)
        ) {
          const originUrl = currentUrlRef.current;
          setNavState({ startedFromUrl: originUrl, progress: 25 });

          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = setInterval(() => {
            setNavState((prev) => {
              if (prev.startedFromUrl === null || prev.progress >= 90) return prev;
              const step = Math.max(1, (90 - prev.progress) * 0.18);
              return { ...prev, progress: Math.min(90, prev.progress + step) };
            });
          }, 120);

          if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = setTimeout(() => {
            setNavState({ startedFromUrl: null, progress: 0 });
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
      aria-valuenow={displayedProgress}
      aria-label={tA11y('loadingPage')}
      className="fixed inset-x-0 top-0 z-[9999] h-[3px] pointer-events-none bg-transparent"
    >
      <div
        className="absolute start-0 top-0 h-full bg-teal transition-all duration-200 ease-out shadow-[0_0_8px_var(--teal)]"
        style={{
          width: `${displayedProgress}%`,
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
