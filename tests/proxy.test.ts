import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetClaims = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getClaims: mockGetClaims,
    },
  })),
}));

import { isPublicRoute, updateSession } from '@/lib/supabase/proxy';

describe('isPublicRoute', () => {
  it('allows auth routes including /auth/* with trailing slash', () => {
    expect(isPublicRoute('/login')).toBe(true);
    expect(isPublicRoute('/register')).toBe(true);
    expect(isPublicRoute('/forgot-password')).toBe(true);
    expect(isPublicRoute('/reset-password')).toBe(true);
    expect(isPublicRoute('/invite/token-123')).toBe(true);
    expect(isPublicRoute('/auth/confirm')).toBe(true);
  });

  it('requires authentication for /authorisations and other app routes', () => {
    expect(isPublicRoute('/authorisations')).toBe(false);
    expect(isPublicRoute('/authorisations/123')).toBe(false);
    expect(isPublicRoute('/auth')).toBe(false);
    expect(isPublicRoute('/dashboard')).toBe(false);
    expect(isPublicRoute('/files')).toBe(false);
  });
});

describe('updateSession', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key';
  });

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    }
    if (originalKey === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalKey;
    }
  });

  it('throws when NEXT_PUBLIC_SUPABASE_URL is missing', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const req = new NextRequest('http://localhost:3000/dashboard');
    await expect(updateSession(req)).rejects.toThrow('NEXT_PUBLIC_SUPABASE_URL');
  });

  it('throws when NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const req = new NextRequest('http://localhost:3000/dashboard');
    await expect(updateSession(req)).rejects.toThrow('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  });

  it('redirects signed-out requests to /authorisations to /login', async () => {
    mockGetClaims.mockResolvedValue({ data: null, error: null });
    const req = new NextRequest('http://localhost:3000/authorisations');

    const res = await updateSession(req);

    expect(mockGetClaims).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?next=%2Fauthorisations',
    );
  });

  it('allows signed-out requests to /auth/confirm', async () => {
    mockGetClaims.mockResolvedValue({ data: null, error: null });
    const req = new NextRequest('http://localhost:3000/auth/confirm?token_hash=abc&type=signup');

    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('treats getClaims errors as unauthenticated', async () => {
    mockGetClaims.mockResolvedValue({ data: null, error: { message: 'invalid jwt' } });
    const req = new NextRequest('http://localhost:3000/files');

    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/login?next=%2Ffiles');
  });

  it('allows signed-in requests with claims.sub and does not set x-pathname', async () => {
    mockGetClaims.mockResolvedValue({
      data: { claims: { sub: 'user-123' } },
      error: null,
    });
    const req = new NextRequest('http://localhost:3000/authorisations');

    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(req.headers.get('x-pathname')).toBeNull();
  });

  it('sanitizes next param when redirecting signed-in users away from /login', async () => {
    mockGetClaims.mockResolvedValue({
      data: { claims: { sub: 'user-123' } },
      error: null,
    });

    const evilReq = new NextRequest('http://localhost:3000/login?next=/%09/evil.com');
    const evilRes = await updateSession(evilReq);
    expect(evilRes.status).toBe(307);
    expect(evilRes.headers.get('location')).toBe('http://localhost:3000/dashboard');

    const safeReq = new NextRequest('http://localhost:3000/login?next=%2Ffiles%3Fq%3D1');
    const safeRes = await updateSession(safeReq);
    expect(safeRes.status).toBe(307);
    expect(safeRes.headers.get('location')).toBe('http://localhost:3000/files?q=1');
  });
});
