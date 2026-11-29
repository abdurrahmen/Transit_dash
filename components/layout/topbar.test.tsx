import { describe, it, expect, vi } from 'vitest';

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers({ 'x-pathname': '/dashboard' })),
  cookies: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue({ value: 'fr' }),
  }),
}));

vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn().mockResolvedValue((key: string) => key),
}));

/**
 * Topbar Component Tests
 * 
 * Validates the topbar structure and styling requirements:
 * - 56px height (h-14 = 3.5rem = 56px)
 * - bg-card background
 * - border-b with border-border color
 * - Flexbox layout with space-between alignment
 * - 16px horizontal padding (px-4 = 1rem = 16px)
 * - Semantic header element with proper ARIA label
 * - Server Component (no 'use client' directive)
 * - Integrates LanguageSwitch, ThemeMenu, and UserMenu
 */
describe('Topbar', () => {
  it('should be a Server Component (no use client directive)', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).not.toContain("'use client'");
    expect(fileContent).not.toContain('"use client"');
  });

  it('should use semantic header element', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('<header');
  });

  it('should have correct height class (h-14 = 56px)', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('h-14');
  });

  it('should have correct background and border classes', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('bg-card');
    expect(fileContent).toContain('border-b');
    expect(fileContent).toContain('border-border');
  });

  it('should use flexbox layout with space-between', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('flex');
    expect(fileContent).toContain('items-center');
    expect(fileContent).toContain('justify-between');
  });

  it('should use logical horizontal padding (px-4 = 16px)', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('px-4');
  });

  it('should have proper ARIA label', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('aria-label');
  });

  it('should be an async function (Server Component)', async () => {
    const { Topbar } = await import('./topbar');
    const result = await Topbar();
    expect(result).toBeDefined();
  });

  it('should integrate LanguageSwitch, ThemeMenu, and UserMenu', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('LanguageSwitch');
    expect(fileContent).toContain('ThemeMenu');
    expect(fileContent).toContain('UserMenu');
  });
});
