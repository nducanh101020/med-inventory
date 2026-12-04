# User-Delegated Google OAuth and Per-Sheet Permission Gating

We authenticate users with Google Identity Services on the frontend (`initTokenClient` requesting `https://www.googleapis.com/auth/spreadsheets.readonly`, `openid`, `email`, and `profile`) and forward the Google `access_token` as a `Bearer` token to `med-api`, which passes it per-request to `SheetFeedPort` to read the three separate Google Spreadsheets and returns per-spreadsheet `PERMISSION_DENIED` states when Google returns 403/404 instead of failing the whole app.

## Considered Options

- **Backend Service Account + static allowlist (`AUTH_USERS_JSON`)**: Rejected because access to the three spreadsheets is already governed directly via Google Drive sharing per user, and a Service Account would bypass per-spreadsheet user permissions or force us to maintain a separate user/role store.
- **OAuth Authorization Code flow with encrypted `HttpOnly` refresh-token cookies**: Rejected to keep `med-api` completely stateless and `$0` without storing `GOOGLE_CLIENT_SECRET` or managing cookie encryption/session state in Phase 1.

## Consequences

- `SheetFeedPort` must accept the caller's `accessToken` per invocation and never store it in module-level Worker state.
- Any in-memory cache keys (`@nestjs/cache-manager`) must be scoped by the verified Google user ID (`sub` or `email`) so one user's spreadsheet data can never leak to another user who lacks Drive permission for that file.
- Frontend handles 60-minute Google access-token expiry via silent re-authorization (`requestAccessToken({ prompt: '' })`) or a re-login prompt when `med-api` returns `401`.
