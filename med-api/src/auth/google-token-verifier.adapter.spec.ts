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
});
