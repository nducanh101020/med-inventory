import { GoogleTokenVerifierAdapter } from './google-token-verifier.adapter';

describe('GoogleTokenVerifierAdapter', () => {
  it('returns verified user profile on 200 userinfo response', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          sub: 'google-sub-1',
          email: 'staff@hospital.vn',
          name: 'Staff User',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const adapter = new GoogleTokenVerifierAdapter(mockFetch);
    const user = await adapter.verify('valid-token');

    expect(mockFetch).toHaveBeenCalledWith(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      expect.objectContaining({
        headers: { Authorization: 'Bearer valid-token' },
      }),
    );
    expect(user).toEqual({
      sub: 'google-sub-1',
      email: 'staff@hospital.vn',
      name: 'Staff User',
    });
  });

  it('returns null when Google rejects the token with 401', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Unauthorized', { status: 401 }));

    const adapter = new GoogleTokenVerifierAdapter(mockFetch);
    await expect(adapter.verify('invalid-token')).resolves.toBeNull();
  });

  it('invokes default globalThis.fetch with globalThis receiver (Cloudflare workerd compatibility)', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = function (
      this: unknown,
      _input: RequestInfo | URL,
      _init?: RequestInit,
    ) {
      if (this !== globalThis) {
        throw new TypeError('Illegal invocation');
      }
      return Promise.resolve(
        new Response(JSON.stringify({ sub: 's1', email: 'u@test.vn' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    } as typeof fetch;

    try {
      const adapter = new GoogleTokenVerifierAdapter();
      await expect(adapter.verify('token')).resolves.toEqual({
        sub: 's1',
        email: 'u@test.vn',
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
