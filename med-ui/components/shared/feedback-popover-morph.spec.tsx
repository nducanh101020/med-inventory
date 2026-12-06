import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedbackPopoverMorph } from '@/components/shared/feedback-popover-morph';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';

vi.mock('next/navigation', () => ({
  usePathname: () => '/main-warehouse',
}));

describe('FeedbackPopoverMorph', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv(
      'NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL',
      'https://script.google.com/macros/s/test-deploy/exec',
    );
    clearAuthSession();
    setAuthSession('valid-token', 3600);
  });

  afterEach(() => {
    clearAuthSession();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('morphs open, shows current screen + user, validates note, and submits to Apps Script', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: {
                sub: 'u1',
                email: 'tester@hospital.vn',
                name: 'Bác sĩ Test',
              },
              permissions: {
                tenders: { status: 'granted', spreadsheetId: 's1' },
                retailWarehouse: { status: 'granted', spreadsheetId: 's2' },
                mainWarehouse: { status: 'granted', spreadsheetId: 's3' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    const user = userEvent.setup();
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <AuthProvider>
          <FeedbackPopoverMorph />
        </AuthProvider>
      </SWRConfig>,
    );

    await user.click(screen.getByRole('button', { name: /mở hộp feedback/i }));

    expect(
      await screen.findByText('Quản Lý Kho Chính (/main-warehouse)'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Bác sĩ Test'),
    ).toBeInTheDocument();

    const textarea = screen.getByLabelText(/nội dung feedback/i);
    await user.type(textarea, 'abc');
    await user.click(screen.getByRole('button', { name: /^gửi$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/tối thiểu 5/i);

    await user.clear(textarea);
    await user.type(textarea, 'Bảng tồn kho nhìn rất rõ ràng!');
    await user.click(screen.getByRole('button', { name: /^gửi$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/đã gửi feedback thành công/i),
      ).toBeInTheDocument();
    });

    const feedbackCall = fetchSpy.mock.calls.find(([input]) =>
      String(input).includes('script.google.com'),
    );
    expect(feedbackCall).toBeDefined();
    const submitted = JSON.parse(String(feedbackCall?.[1]?.body));
    expect(submitted.screen).toBe('Quản Lý Kho Chính (/main-warehouse)');
    expect(submitted.user).toBe('Bác sĩ Test');
    expect(submitted.note).toBe('Bảng tồn kho nhìn rất rõ ràng!');
  });

  it('updates transform directly during drag without opening on click', () => {
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <AuthProvider>
          <FeedbackPopoverMorph />
        </AuthProvider>
      </SWRConfig>,
    );

    const trigger = screen.getByRole('button', { name: /mở hộp feedback/i });
    const container = trigger.parentElement as HTMLElement;

    fireEvent.pointerDown(trigger, { button: 0, clientX: 500, clientY: 500 });
    fireEvent.pointerMove(window, { clientX: 440, clientY: 460 });
    expect(container.style.transform).toBe('translate3d(-60px, -40px, 0px)');

    fireEvent.pointerUp(window);
    fireEvent.click(trigger);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('detects the underlying UI region from widget position via elementsFromPoint', async () => {
    const user = userEvent.setup();
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <AuthProvider>
          <div data-feedback-region="Bảng dữ liệu">Table Region</div>
          <FeedbackPopoverMorph />
        </AuthProvider>
      </SWRConfig>,
    );

    const trigger = screen.getByRole('button', { name: /mở hộp feedback/i });
    const container = trigger.parentElement as HTMLElement;
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 120,
      height: 40,
      right: 220,
      bottom: 140,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });
    const regionEl = screen.getByText('Table Region');
    Object.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: vi.fn(() => [trigger, regionEl]),
    });

    await user.click(trigger);
    expect(await screen.findByText('Vùng: Bảng dữ liệu')).toBeInTheDocument();
  });

  it('resizes the expanded popover when dragging the corner resize handle', async () => {
    const user = userEvent.setup();
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <AuthProvider>
          <FeedbackPopoverMorph />
        </AuthProvider>
      </SWRConfig>,
    );

    await user.click(screen.getByRole('button', { name: /mở hộp feedback/i }));
    const dialog = await screen.findByRole('dialog');
    const resizeHandle = screen.getByRole('button', {
      name: /kéo để thay đổi kích thước hộp feedback/i,
    });

    fireEvent.pointerDown(resizeHandle, {
      button: 0,
      clientX: 400,
      clientY: 400,
    });
    fireEvent.pointerMove(window, { clientX: 320, clientY: 340 });
    fireEvent.pointerUp(window);

    expect(dialog.style.width).toBe('432px');
    expect(dialog.style.height).toBe('380px');
  });
});
