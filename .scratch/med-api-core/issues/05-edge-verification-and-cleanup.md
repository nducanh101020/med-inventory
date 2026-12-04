# 05: Edge Cold-Start Verification, Wrangler Dev Probe & Validation Cleanup

**What to build:** Finalize `med-api` for `$0` Cloudflare Workers Free deployment by removing obsolete `class-validator`/`class-transformer` usage across the app in favor of `zod` + `StandardSchemaValidationPipe`, ensuring structured edge observability/health endpoints remain intact, running the full test/lint/build suite, and verifying real Worker execution & cold-start CPU behavior under `wrangler dev` and `wrangler deploy --dry-run` (optimizing or slimming the Worker HTTP adapter per ADR-0002 if NestJS bootstrap approaches the `10 ms` CPU ceiling).

**Blocked by:** 03 (Screen 2 (Retail Warehouse) List, ID VT Cost Join & Column M Drill-Down), 04 (Screen 3 (Main Warehouse) TongHop Table, Expiry Alerts & Dual-Tab Drill-Down)

**Status:** ready-for-agent

- [ ] No remaining DTO or pipe relies on `class-validator` / `class-transformer` (global `ValidationPipe` / `ClassSerializerInterceptor` replaced or removed cleanly in favor of `StandardSchemaValidationPipe` + `zod` per ADR-0002 and `AGENTS.md`), and unused starter packages are cleaned up if no longer referenced.
- [ ] Full `med-api` suite passes (`npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`).
- [ ] `wrangler dev` starts the built Worker cleanly and serves `/health/live`, `/health/ready`, and authenticated/unauthenticated probes (`/api/v1/auth/me` returning `401` without a token) inside the `workerd` runtime.
- [ ] Cold-start and warm-request latency/bundle metrics are measured; if `createNestHttpServer` exceeds or threatens Cloudflare Workers Free's `10 ms` CPU limit, the Worker HTTP entrypoint/bootstrap is slimmed down while preserving all pure domain services and passing all tests.
- [ ] `npm run cf:dry-run` (`nest build && wrangler deploy --dry-run`) succeeds cleanly within Cloudflare Workers Free limits (`64 MiB` uncompressed), and `wrangler.jsonc` / `.env.example` document all required non-secret vars (`SPREADSHEET_*_ID`, `CACHE_TTL_MS`, etc.).
- [ ] Follow `nestjs-best-practices` and `workers-best-practices` (no module-level mutable request state, proper error handling, structured logs, clean shutdown/lifecycle).
