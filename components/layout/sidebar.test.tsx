import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cookies } from 'next/headers';

// Mock next/headers
vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

// Mock next-intl/server
vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn(() => (key: string) => key),
}));

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should be a Server Component (no use client directive)', async () => {
    const fileContent = await import('fs').then((fs) =>
      fs.promises.readFile(
        './components/layout/sidebar.tsx',
        'utf-8'
      )
    );
    expect(fileContent).not.toContain("'use client'");
    expect(fileContent).not.toContain('"use client"');
  });

  it('should read sidebar-collapsed cookie', async () => {
    const mockCookies = {
      get: vi.fn((name: string) => {
        if (name === 'sidebar-collapsed') return { value: 'false' };
        if (name === 'locale') return { value: 'fr' };
        return undefined;
      }),
    };
    vi.mocked(cookies).mockResolvedValue(
      mockCookies as unknown as Awaited<ReturnType<typeof cookies>>
    );

    const { Sidebar } = await import('./sidebar');
    await Sidebar();

    expect(mockCookies.get).toHaveBeenCalledWith('sidebar-collapsed');
  });

  it('should handle collapsed state true', async () => {
    const mockCookies = {
      get: vi.fn((name: string) => {
        if (name === 'sidebar-collapsed') return { value: 'true' };
        if (name === 'locale') return { value: 'fr' };
        return undefined;
      }),
    };
    vi.mocked(cookies).mockResolvedValue(
      mockCookies as unknown as Awaited<ReturnType<typeof cookies>>
    );

    const { Sidebar } = await import('./sidebar');
    const result = await Sidebar();

    // Component should return JSX
    expect(result).toBeDefined();
  });

  it('should handle collapsed state false', async () => {
    const mockCookies = {
      get: vi.fn((name: string) => {
        if (name === 'sidebar-collapsed') return { value: 'false' };
        if (name === 'locale') return { value: 'fr' };
        return undefined;
      }),
    };
    vi.mocked(cookies).mockResolvedValue(
      mockCookies as unknown as Awaited<ReturnType<typeof cookies>>
    );

    const { Sidebar } = await import('./sidebar');
    const result = await Sidebar();

    expect(result).toBeDefined();
  });

  it('should handle missing cookie (defaults to expanded)', async () => {
    const mockCookies = {
      get: vi.fn((name: string) => {
        if (name === 'locale') return { value: 'fr' };
        return undefined;
      }),
    };
    vi.mocked(cookies).mockResolvedValue(
      mockCookies as unknown as Awaited<ReturnType<typeof cookies>>
    );

    const { Sidebar } = await import('./sidebar');
    const result = await Sidebar();

    expect(result).toBeDefined();
  });
});
