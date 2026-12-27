import { GoogleSheetsFeedAdapter } from './google-sheets-feed.adapter';

describe('GoogleSheetsFeedAdapter', () => {
  it('fetches batchGet ranges with Bearer accessToken and maps 200 to OK', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          spreadsheetId: 'sheet-1',
          valueRanges: [
            { range: 'TongHop!A1:B2', values: [['Mã VT', 'Tên'], ['VT01', 'Bơm']] },
            { range: 'NhapKho!A1:B1', values: [['STT', 'Ngày nhập']] },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const adapter = new GoogleSheetsFeedAdapter(mockFetch);
    const result = await adapter.fetchSheetRanges('user-token-123', 'sheet-1', [
      'TongHop!A1:B2',
      'NhapKho!A1:B1',
    ]);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toContain(
      'https://sheets.googleapis.com/v4/spreadsheets/sheet-1/values:batchGet',
    );
    expect(url).toContain('ranges=TongHop%21A1%3AB2');
    expect(url).toContain('ranges=NhapKho%21A1%3AB1');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer user-token-123',
    });

    expect(result).toEqual({
      status: 'OK',
      ranges: {
        'TongHop!A1:B2': [
          ['Mã VT', 'Tên'],
          ['VT01', 'Bơm'],
        ],
        'NhapKho!A1:B1': [['STT', 'Ngày nhập']],
      },
    });
  });

  it('maps 403 and 404 responses to PERMISSION_DENIED', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Forbidden', { status: 403 }))
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }));

    const adapter = new GoogleSheetsFeedAdapter(mockFetch);

    await expect(
      adapter.checkAccess('user-token-123', 'sheet-forbidden'),
    ).resolves.toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'sheet-forbidden',
      reason: 'FORBIDDEN',
    });

    await expect(
      adapter.fetchSheetRanges('user-token-123', 'sheet-missing', ['A1:B2']),
    ).resolves.toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'sheet-missing',
      reason: 'NOT_FOUND',
    });
  });

  it('maps 401 response to UNAUTHENTICATED', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Unauthorized', { status: 401 }));

    const adapter = new GoogleSheetsFeedAdapter(mockFetch);

    await expect(adapter.checkAccess('expired-token', 'sheet-1')).resolves.toEqual({
      status: 'UNAUTHENTICATED',
    });
  });

  it('appends rows via Sheets values:append and differentiates INSUFFICIENT_SCOPE vs FORBIDDEN on 403', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            spreadsheetId: 'sheet-log',
            updates: { updatedRows: 2 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 403,
              status: 'PERMISSION_DENIED',
              details: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }],
            },
          }),
          { status: 403, headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response('The caller does not have permission', { status: 403 }),
      );

    const adapter = new GoogleSheetsFeedAdapter(mockFetch);

    await expect(
      adapter.appendValues('write-token', 'sheet-log', 'XacNhanGoiHang!A1:N', [
        ['GH-01', '2026-12-27 10:00:00'],
        ['GH-01', '2026-12-27 10:00:00'],
      ]),
    ).resolves.toEqual({
      status: 'OK',
      updatedRows: 2,
    });

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe(
      'https://sheets.googleapis.com/v4/spreadsheets/sheet-log/values/XacNhanGoiHang!A1%3AN:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS',
    );
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer write-token',
      'Content-Type': 'application/json',
    });

    await expect(
      adapter.appendValues('ro-token', 'sheet-log', 'XacNhanGoiHang!A1:N', [
        ['GH-02'],
      ]),
    ).resolves.toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'sheet-log',
      reason: 'INSUFFICIENT_SCOPE',
    });

    await expect(
      adapter.appendValues('write-token', 'sheet-log', 'XacNhanGoiHang!A1:N', [
        ['GH-03'],
      ]),
    ).resolves.toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'sheet-log',
      reason: 'FORBIDDEN',
    });
  });
});
