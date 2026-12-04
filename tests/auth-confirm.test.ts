import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockVerifyOtp = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      verifyOtp: mockVerifyOtp,
    },
  })),
}));

import { GET } from '@/app/auth/confirm/route';

describe('GET /auth/confirm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['signup', 'recovery', 'invite', 'magiclink', 'email_change', 'email'])(
    'verifies allowed OTP type "%s" and redirects to safe next path',
    async (type) => {
      mockVerifyOtp.mockResolvedValue({ error: null });
      const req = new NextRequest(
        `http://localhost:3000/auth/confirm?token_hash=tok123&type=${type}&next=%2Freset-password`,
      );

      const res = await GET(req);

      expect(mockVerifyOtp).toHaveBeenCalledWith({
        type,
        token_hash: 'tok123',
      });
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/reset-password');
    },
  );

  it('rejects unsupported OTP types without calling verifyOtp', async () => {
    const req = new NextRequest(
      'http://localhost:3000/auth/confirm?token_hash=tok123&type=sms&next=%2Fdashboard',
    );

    const res = await GET(req);

    expect(mockVerifyOtp).not.toHaveBeenCalled();
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?error=auth_confirmation_failed',
    );
  });

  it('sanitizes unsafe next parameter through safeNextPath', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    const req = new NextRequest(
      'http://localhost:3000/auth/confirm?token_hash=tok123&type=recovery&next=/%09/evil.com',
    );

    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it('redirects to /login?error=auth_confirmation_failed when verifyOtp fails', async () => {
    mockVerifyOtp.mockResolvedValue({ error: { message: 'expired token' } });
    const req = new NextRequest(
      'http://localhost:3000/auth/confirm?token_hash=expired&type=signup',
    );

    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?error=auth_confirmation_failed',
    );
  });
});
