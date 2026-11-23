import { describe, it, expect, vi } from 'vitest';

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers({ 'x-pathname': '/' })),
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
 * - Search button in center
 * - User menu placeholder with Avatar
 * 
 * Requirements: 11.3, 11.10, 11.11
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
    const result = Topbar();
    
    // Server Component async functions return JSX
    expect(result).toBeDefined();
  });

  it('should import Search icon from lucide-react', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain("from 'lucide-react'");
    expect(fileContent).toContain('Search');
  });

  it('should import Button component', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain("from '@/components/ui/button'");
  });

  it('should import Avatar components', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain("from '@/components/ui/avatar'");
    expect(fileContent).toContain('Avatar');
    expect(fileContent).toContain('AvatarFallback');
  });

  it('should contain search button with ghost variant', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('variant="ghost"');
    expect(fileContent).toContain('aria-label="Search"');
  });

  it('should contain Avatar with fallback', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).toContain('<Avatar');
    expect(fileContent).toContain('<AvatarFallback');
  });

  it('should have three main layout sections (start, center, end)', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/topbar.tsx',
        'utf-8'
      )
    );
    // Count div elements with flex and items-center classes (layout containers)
    const flexContainers = (fileContent.match(/flex items-center/g) || []).length;
    expect(flexContainers).toBeGreaterThanOrEqual(3);
  });
});
