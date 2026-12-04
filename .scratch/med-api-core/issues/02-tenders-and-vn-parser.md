# 02: Screen 4 (Tenders) Endpoints & Vietnamese Parsing Foundation

**What to build:** Full Screen 4 (**Quản Lý Thầu & Tiếp Liệu**) API replacing the starter `TendersModule` stub and establishing the shared Vietnamese normalization utilities (`vn-parser`) used across all three screens. Calling `GET /api/v1/tenders` (authenticated via Google OAuth, supporting `zod`-validated `?refresh=true`) reads `Thông tin gói thầu` and `Ban nhap thong tin VTTH` via `SheetFeedPort`, computes contract **Gói thầu** summaries and item-level **Mã** rows, keeps **Cảnh báo hết thầu** at `UNLINKED`, caches per `userId`, or returns a structured `PERMISSION_DENIED` payload if the user lacks Drive access to the tender spreadsheet.

**Blocked by:** 01 (Google OAuth Guard, Auth /me Endpoint & Per-User SheetFeedPort Foundation)

**Status:** ready-for-agent

- [ ] Shared Vietnamese parser/normalizer (`vn-parser`) handles dot-grouped integers (`1.524`, `"  16.800.000 "`), comma-decimal numbers (`750.000,00`), comma-decimal percentages & decimal ratios (`38,15%` or `0.3815` normalized to `0..100`), `DD/MM/YYYY` dates, 10-char zero-padded `Mã Số Thuế` (`500391288` → `0500391288`), and trimmed identifiers preserving Vietnamese diacritics (`BỘ 001`).
- [ ] `Thông tin gói thầu` parser disambiguates the two `Giá trị các phần` headers by column index, keeps only rows where `STT` is a positive integer and **Phần** is non-empty, and excludes supplier footer summary rows (`Việt Đông`, `Y khoa`, `Lê Lợi`).
- [ ] `Ban nhap thong tin VTTH` parser reads headers from row 1, skips blank rows (2–3) and the top summary row (row 4), maps columns `A:N` accurately (supplier, **Phần**, **Mã**, contract number, unit, requesting departments, item description, unit price, awarded qty, extra purchase option, call-off, executed qty, remaining qty, `% đã thực hiện`), and defaults **Cảnh báo hết thầu** to `UNLINKED` (`null` qty).
- [ ] `GET /api/v1/tenders` uses `StandardSchemaValidationPipe` (`zod`) for query validation (`400` on invalid/unknown params), caches normalized per-user results unless `?refresh=true`, and returns `{ status: 'PERMISSION_DENIED', spreadsheetId, screen, message }` when Google returns 403/404.
- [ ] Pure domain service logic is decoupled from NestJS HTTP and verified end-to-end via `supertest` against `AppModule` using anonymized slices matching the real `Ban nhap thong tin VTTH` & `Thông tin gói thầu` schemas.
- [ ] Follow `nestjs-best-practices` (DI injection tokens, constructor injection, single-responsibility pure domain service, error handling, caching) while using `zod` (`StandardSchemaValidationPipe` per `AGENTS.md`) instead of `class-validator`.
