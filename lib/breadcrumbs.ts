export interface BreadcrumbItem {
  label: string;
  href?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolves a single URL segment to its `breadcrumb` message key.
 * UUID segments map to `detail`; segments without a translation key return `null`
 * so unknown or raw path segments are never exposed in the UI.
 */
export function resolveBreadcrumbSegmentKey(
  segment: string,
  hasKey: (key: string) => boolean,
): string | null {
  if (UUID_REGEX.test(segment)) {
    return hasKey('detail') ? 'detail' : null;
  }

  if (hasKey(segment)) {
    return segment;
  }

  return null;
}

/**
 * Builds the ordered breadcrumb trail for a given pathname.
 */
export function buildBreadcrumbs(
  pathname: string,
  hasKey: (key: string) => boolean,
  translate: (key: string) => string,
): BreadcrumbItem[] {
  const segments = pathname.split('/').filter(Boolean);

  if (
    segments.length === 0 ||
    (segments.length === 1 && segments[0] === 'dashboard')
  ) {
    return [{ label: translate('dashboard') }];
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: translate('home'), href: '/dashboard' },
  ];

  let currentPath = '';
  for (const segment of segments) {
    if (segment === 'dashboard') continue;
    currentPath += `/${segment}`;

    const key = resolveBreadcrumbSegmentKey(segment, hasKey);
    if (!key) {
      continue;
    }

    breadcrumbs.push({
      label: translate(key),
      href: currentPath,
    });
  }

  return breadcrumbs;
}
