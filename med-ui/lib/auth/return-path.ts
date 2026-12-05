export const DEFAULT_AUTHENTICATED_ROUTE = '/dashboard';

/** Accept only internal relative routes and block external/protocol-relative redirect targets. */
export function sanitizeReturnPath(candidate: string | null | undefined): string {
  if (!candidate) {
    return DEFAULT_AUTHENTICATED_ROUTE;
  }
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/login')
  ) {
    return DEFAULT_AUTHENTICATED_ROUTE;
  }
  return trimmed;
}
