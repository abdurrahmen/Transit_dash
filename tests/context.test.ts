import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRpc = vi.fn();

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return {
    ...actual,
    cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
  };
});

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc: mockRpc,
  })),
}));

import { getContext } from '@/lib/auth/context';

describe('getContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws when get_my_context fails so the error boundary handles it', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'connection timeout' },
    });

    await expect(getContext()).rejects.toThrow('connection timeout');
  });

  it('returns null when get_my_context returns no data', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(getContext()).resolves.toBeNull();
  });

  it('returns null when the user has no active membership', async () => {
    mockRpc.mockResolvedValue({
      data: {
        user: { id: 'u1', email: 'broker@transit.dz' },
        profile: {
          id: 'u1',
          full_name: 'Karim',
          email: 'broker@transit.dz',
          phone: null,
          locale: 'fr',
        },
        firm: null,
        membership: null,
        roles: [],
        permissions: [],
        can_sign: false,
        delegate: null,
        deactivated: false,
      },
      error: null,
    });

    await expect(getContext()).resolves.toBeNull();
  });

  it('returns the context when the user has an active membership', async () => {
    const activeContext = {
      user: { id: 'u1', email: 'broker@transit.dz' },
      profile: {
        id: 'u1',
        full_name: 'Karim',
        email: 'broker@transit.dz',
        phone: null,
        locale: 'fr',
      },
      firm: { id: 'f1', name: 'Transit Express' },
      membership: { id: 'm1', status: 'active' },
      roles: ['declarant'],
      permissions: ['files.read_all'],
      can_sign: true,
      delegate: null,
      deactivated: false,
    };

    mockRpc.mockResolvedValue({
      data: activeContext,
      error: null,
    });

    await expect(getContext()).resolves.toEqual(activeContext);
  });

  it('preserves deactivated state so onboarding can render the deactivated notice', async () => {
    const deactivatedContext = {
      user: { id: 'u1', email: 'broker@transit.dz' },
      profile: {
        id: 'u1',
        full_name: 'Karim',
        email: 'broker@transit.dz',
        phone: null,
        locale: 'fr',
      },
      firm: null,
      membership: { id: 'm1', status: 'deactivated' },
      roles: [],
      permissions: [],
      can_sign: false,
      delegate: null,
      deactivated: true,
    };

    mockRpc.mockResolvedValue({
      data: deactivatedContext,
      error: null,
    });

    await expect(getContext()).resolves.toEqual(deactivatedContext);
  });
});
