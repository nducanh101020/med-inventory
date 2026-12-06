import { requireFeedbackWebhookUrl } from '@/lib/env';
import { getScreenTitleByPathname } from '@/lib/nav/screens';
import type { AuthUserProfile } from '@/services/types';

export const FEEDBACK_NOTE_MIN_LENGTH = 5;
export const FEEDBACK_NOTE_MAX_LENGTH = 1000;

export interface UxFeedbackPayload {
  timestamp: string;
  screen: string;
  user: string;
  note: string;
}

export function formatFeedbackScreen(
  pathname: string | null,
  region?: string | null,
): string {
  const title = getScreenTitleByPathname(pathname);
  const base = pathname ? `${title} (${pathname})` : title;
  return region ? `${base} · Vùng: ${region}` : base;
}

const SLOT_REGION_LABELS: Record<string, string> = {
  sidebar: 'Menu điều hướng',
  'table-container': 'Bảng dữ liệu',
  chart: 'Biểu đồ',
  'drawer-content': 'Drawer chi tiết',
  'sheet-content': 'Bảng chi tiết',
  card: 'Thẻ thông tin',
};

/** Detect the UI region/component underneath a floating widget element using its viewport center. */
export function detectFeedbackRegion(
  widgetElement: HTMLElement | null,
): string | null {
  if (
    !widgetElement ||
    typeof document === 'undefined' ||
    typeof document.elementsFromPoint !== 'function'
  ) {
    return null;
  }

  const rect = widgetElement.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return null;
  }

  const cx = Math.min(
    Math.max(0, rect.left + rect.width / 2),
    Math.max(0, window.innerWidth - 1),
  );
  const cy = Math.min(
    Math.max(0, rect.top + rect.height / 2),
    Math.max(0, window.innerHeight - 1),
  );

  const stack = document.elementsFromPoint(cx, cy);
  for (const el of stack) {
    if (widgetElement.contains(el)) {
      continue;
    }
    const explicitRegion = el
      .closest('[data-feedback-region]')
      ?.getAttribute('data-feedback-region');
    if (explicitRegion) {
      return explicitRegion;
    }
    const slotEl = el.closest('[data-slot]');
    const slotName = slotEl?.getAttribute('data-slot');
    if (slotName && SLOT_REGION_LABELS[slotName]) {
      return SLOT_REGION_LABELS[slotName];
    }
  }

  return null;
}

export function formatFeedbackUser(
  user: AuthUserProfile | null | undefined,
): string {
  if (!user) {
    return 'Chưa xác định';
  }
  const name = user.name?.trim();
  const email = user.email?.trim();
  if (name && email) {
    return `${name}`;
  }
  return email || name || 'Chưa xác định';
}

export function buildDeviceMeta(): string {
  if (typeof window === 'undefined') {
    return 'server';
  }
  const viewport = `${window.innerWidth}x${window.innerHeight}`;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Mac OS X/.test(ua)
      ? 'macOS'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Android/.test(ua)
          ? 'Android'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'OS';
  return `${viewport} · ${os} · ${browser}`;
}

export function validateFeedbackNote(rawNote: string): string | null {
  const trimmed = rawNote.trim();
  if (trimmed.length < FEEDBACK_NOTE_MIN_LENGTH) {
    return `Vui lòng nhập tối thiểu ${FEEDBACK_NOTE_MIN_LENGTH} ký tự.`;
  }
  if (trimmed.length > FEEDBACK_NOTE_MAX_LENGTH) {
    return `Nội dung tối đa ${FEEDBACK_NOTE_MAX_LENGTH} ký tự.`;
  }
  return null;
}

export async function submitUxFeedback(
  input: Omit<UxFeedbackPayload, 'timestamp'> & { timestamp?: string },
): Promise<void> {
  const validationError = validateFeedbackNote(input.note);
  if (validationError) {
    throw new Error(validationError);
  }

  const webhookUrl = requireFeedbackWebhookUrl();
  const payload: UxFeedbackPayload = {
    timestamp: input.timestamp ?? new Date().toISOString(),
    screen: input.screen,
    user: input.user,
    note: input.note.trim(),
  };

  // Use text/plain so Google Apps Script Web Apps do not fail on a CORS preflight.
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Không thể gửi feedback (HTTP ${response.status}).`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const body = (await response.json()) as { ok?: boolean; error?: string };
    if (body.ok === false) {
      throw new Error(body.error || 'Apps Script từ chối lưu feedback.');
    }
  }
}
