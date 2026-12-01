import { describe, it, expect } from 'vitest';
import fr from '@/messages/fr.json';
import ar from '@/messages/ar.json';
import { buildBreadcrumbs, resolveBreadcrumbSegmentKey } from '@/lib/breadcrumbs';

const frBreadcrumbs = fr.breadcrumb as Record<string, string>;
const hasFrKey = (key: string) => Object.prototype.hasOwnProperty.call(frBreadcrumbs, key);
const translateFr = (key: string) => frBreadcrumbs[key] ?? key;

describe('breadcrumbs', () => {
  it('includes notifications, checklists, rules, new, edit, and detail in fr and ar', () => {
    const requiredKeys = ['notifications', 'checklists', 'rules', 'new', 'edit', 'detail'];
    for (const key of requiredKeys) {
      expect(fr.breadcrumb).toHaveProperty(key);
      expect(ar.breadcrumb).toHaveProperty(key);
    }
  });

  it('shows Dashboard alone on / and /dashboard', () => {
    expect(buildBreadcrumbs('/', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.dashboard },
    ]);
    expect(buildBreadcrumbs('/dashboard', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.dashboard },
    ]);
  });

  it('maps UUID segments to detail and preserves subsequent known segments', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(resolveBreadcrumbSegmentKey(id, hasFrKey)).toBe('detail');

    expect(buildBreadcrumbs(`/files/${id}/edit`, hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.files, href: '/files' },
      { label: fr.breadcrumb.detail, href: `/files/${id}` },
      { label: fr.breadcrumb.edit, href: `/files/${id}/edit` },
    ]);
  });

  it('builds breadcrumbs for settings subpages and notifications', () => {
    expect(buildBreadcrumbs('/settings/checklists', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.settings, href: '/settings' },
      { label: fr.breadcrumb.checklists, href: '/settings/checklists' },
    ]);

    expect(buildBreadcrumbs('/settings/rules', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.settings, href: '/settings' },
      { label: fr.breadcrumb.rules, href: '/settings/rules' },
    ]);

    expect(buildBreadcrumbs('/notifications', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.notifications, href: '/notifications' },
    ]);

    expect(buildBreadcrumbs('/files/new', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.files, href: '/files' },
      { label: fr.breadcrumb.new, href: '/files/new' },
    ]);
  });

  it('hides unknown segments instead of displaying them raw', () => {
    expect(resolveBreadcrumbSegmentKey('raw-secret-slug', hasFrKey)).toBeNull();
    expect(buildBreadcrumbs('/files/raw-secret-slug/edit', hasFrKey, translateFr)).toEqual([
      { label: fr.breadcrumb.home, href: '/dashboard' },
      { label: fr.breadcrumb.files, href: '/files' },
      { label: fr.breadcrumb.edit, href: '/files/raw-secret-slug/edit' },
    ]);
  });
});
