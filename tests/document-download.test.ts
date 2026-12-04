import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import fr from '@/messages/fr.json';

const mockGetUser = vi.fn();
const mockSingle = vi.fn();
const mockCreateSignedUrl = vi.fn();
const mockRpc = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: mockSingle,
        })),
      })),
    })),
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: mockCreateSignedUrl,
      })),
    },
    rpc: mockRpc,
  })),
}));

vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn(async () => (key: string) => {
    const errors = fr.errors as Record<string, unknown>;
    return typeof errors[key] === 'string' ? (errors[key] as string) : key;
  }),
}));

import { GET } from '@/app/(app)/documents/[versionId]/download/route';

describe('GET /documents/[versionId]/download', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });
    mockSingle.mockResolvedValue({
      data: {
        id: 'ver-1',
        storage_path: 'firm-1/doc-1.pdf',
        original_name: 'connaissement.pdf',
        mime_type: 'application/pdf',
        document_id: 'doc-1',
      },
      error: null,
    });
    mockCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://storage.example.com/signed-token' },
      error: null,
    });
  });

  it('responds 503 without redirecting and logs the error when log_access fails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'audit table unavailable' },
    });

    const req = new NextRequest('http://localhost:3000/documents/ver-1/download');
    const res = await GET(req, { params: Promise.resolve({ versionId: 'ver-1' }) });

    expect(res.status).toBe(503);
    expect(res.headers.get('location')).toBeNull();
    expect(await res.text()).toBe(fr.errors.accessLogUnavailable);
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);

    consoleErrorSpy.mockRestore();
  });

  it('redirects 307 to the signed URL when log_access succeeds', async () => {
    mockRpc.mockResolvedValue({ data: null, error: null });

    const req = new NextRequest('http://localhost:3000/documents/ver-1/download');
    const res = await GET(req, { params: Promise.resolve({ versionId: 'ver-1' }) });

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://storage.example.com/signed-token');
  });
});
