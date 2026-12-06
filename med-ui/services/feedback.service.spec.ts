import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatFeedbackScreen,
  formatFeedbackUser,
  submitUxFeedback,
  validateFeedbackNote,
} from './feedback.service';

describe('feedback.service', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv(
      'NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL',
      'https://script.google.com/macros/s/test-deploy/exec',
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('formats screen label and user profile cleanly', () => {
    expect(formatFeedbackScreen('/main-warehouse')).toBe(
      'Quản Lý Kho Chính (/main-warehouse)',
    );
    expect(
      formatFeedbackUser({
        sub: 'u1',
        email: 'kho@hospital.vn',
        name: 'Nguyễn Văn A',
      }),
    ).toBe('Nguyễn Văn A');
    expect(formatFeedbackUser(null)).toBe('Chưa xác định');
  });

  it('validates note length boundaries', () => {
    expect(validateFeedbackNote('  abc ')).toMatch(/tối thiểu 5/i);
    expect(validateFeedbackNote('x'.repeat(1001))).toMatch(/tối đa 1000/i);
    expect(validateFeedbackNote('Bảng kho chính bị tràn chữ')).toBeNull();
  });

  it('throws clear error when NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL', '');
    await expect(
      submitUxFeedback({
        screen: 'Quản Lý Kho Chính (/main-warehouse)',
        user: 'kho@hospital.vn',
        note: 'Nút xuất Excel hơi nhỏ',
      }),
    ).rejects.toThrow(/NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL/);
  });

  it('posts text/plain JSON payload to Apps Script webhook and handles ok/error responses', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await submitUxFeedback({
      timestamp: '2026-12-07T01:35:00.000Z',
      screen: 'Quản Lý Kho Lẻ (/retail-warehouse)',
      user: 'Nguyễn Văn A',
      note: '  Cột tên vật tư cần rộng hơn  ',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://script.google.com/macros/s/test-deploy/exec');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      'Content-Type': 'text/plain;charset=utf-8',
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      timestamp: '2026-12-07T01:35:00.000Z',
      screen: 'Quản Lý Kho Lẻ (/retail-warehouse)',
      user: 'Nguyễn Văn A',
      note: 'Cột tên vật tư cần rộng hơn',
    });
  });
});
