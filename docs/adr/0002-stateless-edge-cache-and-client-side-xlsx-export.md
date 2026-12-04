# Stateless Edge Cache, Pure Domain Services, and Client-Side Excel Export

We keep `med-api` database-free at `$0` on Cloudflare Workers Free by isolating spreadsheet parsing, cross-sheet joins, and business rules in framework-agnostic pure domain services, caching normalized sheet payloads per user in `@nestjs/cache-manager` (short TTL + `?refresh=true`), returning full screen datasets for client-side filtering/pagination, and moving `.xlsx` generation to the frontend.

## Considered Options

- **Cloudflare D1 (SQLite) + Cron sync**: Rejected for Phase 1 because hospital datasets are small (hundreds of rows per screen), Google Sheets remains the read-only source of truth, and D1 adds schema/migration/sync-lag complexity.
- **Backend `.xlsx` generation and server-side pagination**: Rejected to avoid hitting Cloudflare Workers Free's `10 ms` CPU limit and `128 MB` memory ceiling during ZIP/XML workbook generation and repeated filter/sort requests.

## Consequences

- `med-api` uses `StandardSchemaValidationPipe` with `zod` instead of reflection-heavy `class-validator` where appropriate, and pure domain services remain independent of NestJS HTTP so the Worker entrypoint can be slimmed down to a lighter adapter if NestJS cold starts exceed `10 ms` CPU on the Free plan.
- Frontend holds the normalized screen list in memory for instant search, pagination, and `.xlsx` export, while drill-down history (`NhapKho`/`XuatKho`, `nhap_su_dung kho le`) is fetched on demand per item identifier (`Mã VT` or `ID VT`).
