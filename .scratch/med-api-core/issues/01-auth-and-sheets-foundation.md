# 01: Google OAuth Guard, Auth /me Endpoint & Per-User SheetFeedPort Foundation

**What to build:** End-to-end Google OAuth authentication and per-spreadsheet access probing across `med-api`. Every API endpoint (except `@Public()` health probes) enforces a valid Google `access_token` via `GoogleAuthGuard` backed by `GoogleTokenVerifierPort` (with short-TTL SHA-256 token verification caching). Calling `GET /api/v1/auth/me` returns the signed-in user's profile (`sub`, `email`, `name`) and checks Viewer access across the three configured spreadsheets (`SPREADSHEET_TENDERS_ID`, `SPREADSHEET_RETAIL_ID`, `SPREADSHEET_MAIN_ID`) via `SheetFeedPort` (`GoogleSheetsFeedAdapter` using `spreadsheets.values.batchGet` and per-request `accessToken`) + `SheetCachePort` (`@nestjs/cache-manager` strictly keyed by `userId` and bypassed on `?refresh=true`), returning `granted` or `denied` per screen without failing the request when one spreadsheet returns 403/404.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Config validation (`zod`) requires/loads `SPREADSHEET_TENDERS_ID`, `SPREADSHEET_RETAIL_ID`, `SPREADSHEET_MAIN_ID`, and `CACHE_TTL_MS` (and optional token-cache TTL) without breaking existing tests when test overrides/defaults are configured.
- [ ] `GoogleAuthGuard` is registered globally with a `@Public()` decorator opt-out for `/health/live` and `/health/ready`, returning `401` on missing, malformed, or expired Google Bearer tokens and never storing per-request tokens in module-level state.
- [ ] `GoogleTokenVerifierAdapter` and `GoogleSheetsFeedAdapter` (`batchGet`) map HTTP `200`, `401`, and `403`/`404` into typed `SheetFetchResult` variants (`OK`, `UNAUTHENTICATED`, `PERMISSION_DENIED`), verified with `fetch`-stubbed adapter tests.
- [ ] `SheetCachePort` (`@nestjs/cache-manager`) prefixes all cache keys with the verified `userId` (`sub`/`email`) so User B can never read User A's cached spreadsheet data, and `?refresh=true` bypasses cached entries.
- [ ] `GET /api/v1/auth/me` is tested end-to-end via `supertest` against `AppModule` (with `SheetFeedPort` & `GoogleTokenVerifierPort` overridden by in-memory fakes), verifying `401` unauthenticated, `200` with mixed `granted`/`denied` statuses across the 3 spreadsheets, and public access on `/health/*`.
- [ ] Follow `nestjs-best-practices` (DI injection tokens for ports, constructor injection, feature-module boundaries, exception handling, caching) while using `zod` (`StandardSchemaValidationPipe` per `AGENTS.md`) instead of `class-validator`.
