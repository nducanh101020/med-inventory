# Specification: `med-api` Core Backend (Auth, Google Sheets Ingestion, Screens 2, 3, 4)

**Status:** ready-for-agent  
**Target Area:** `med-api` (NestJS 12 on Cloudflare Workers Free `$0`)  
**References:** `GLOSSARY.md`, `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`, `PLAN_NGHIEP_VU.md`

---

## Problem Statement

Hospital staff currently track **Gói thầu** progress, **Kho Lẻ** usage, and **Kho Chính** stock across three separate private Google Spreadsheets and an existing Google Apps Script setup. Running a custom backend API on a strict `$0` budget (Cloudflare Workers Free) while respecting Google Drive's existing per-user sharing permissions creates three problems that must be solved together:

1. Data in the three spreadsheets contains real-world formatting quirks (multiple Vietnamese number formats like `750.000,00`, `1.524`, `"  16.800.000 "`, and `38,15%`; trailing spaces on headers; duplicate header names in `Thông tin gói thầu`; summary rows above/below item tables; tab names with spaces like `nhap_su_dung kho le`; mixed casing on **Mã VT** across `TongHop`, `NhapKho`, and `XuatKho`; and sentinel expiry dates like `31/12/2050`).
2. Different staff members have Drive Viewer access to different subsets of the three spreadsheets; the API must never expose one user's sheet data to another user via shared caches, nor crash the entire dashboard when a user lacks access to one of the three spreadsheets.
3. Heavy operations like `.xlsx` generation or repeated server-side filter/sort round-trips risk hitting Cloudflare Workers Free's `10 ms` CPU limit and `128 MB` RAM ceiling.

---

## Solution

Build a `$0`, database-free NestJS backend (`med-api`) deployed to Cloudflare Workers Free that authenticates each user via their Google OAuth `access_token`, reads only the spreadsheets that user can access through Google Sheets API v4 (`batchGet`), normalizes and joins data in framework-agnostic pure domain services, caches normalized per-user payloads briefly in memory, and returns clean screen datasets + on-demand drill-down payloads to the frontend (which handles UI pagination, interactive search/filter, and `.xlsx` export).

---

## User Stories

### Authentication & Per-Sheet Access Gating

1. As an authorized hospital staff member, I want to log in on the frontend via Google Identity Services and send my Google `access_token` as a `Bearer` token to `med-api`, so that the backend accesses the three Google Spreadsheets strictly under my own permissions without storing passwords or maintaining a user database.
2. As an authenticated staff member, I want an account/permissions check endpoint (`GET /api/v1/auth/me`) that returns my profile (`email`, `name`) and my access status (`granted` or `denied`) for each of the three spreadsheets, so that the frontend knows immediately which screens I can open and which require an access request.
3. As a staff member who lacks Viewer permission on one of the three spreadsheets, I want the endpoint for that screen to return a structured `PERMISSION_DENIED` payload (identifying the missing spreadsheet) instead of failing the entire application, so that I see a clear prompt to request access while still using the screens I already have permission for.
4. As a staff member whose 60-minute Google `access_token` has expired or is invalid, I want `med-api` to return `401 Unauthorized` consistently, so that the frontend can silently re-request a token or prompt me to sign in again.
5. As a system administrator, I want each user's cached spreadsheet data isolated by their verified Google identity (`sub`/`email`), so that User B can never read cached spreadsheet rows fetched earlier by User A.

### Data Ingestion, Normalization & Caching

6. As an API consumer, I want `med-api` to fetch multiple tabs from each spreadsheet in a single Google Sheets `batchGet` HTTP call, so that loading a screen uses at most 1 subrequest per spreadsheet and stays well under Google Sheets API rate limits and Cloudflare subrequest limits.
7. As a staff member viewing tables or switching filters repeatedly, I want `med-api` to cache parsed per-user spreadsheet payloads in memory for a short TTL (60–120 seconds), so that subsequent screen loads or drill-downs respond instantly without re-calling Google Sheets.
8. As a staff member who just updated a Google Sheet, I want to pass `?refresh=true` on a screen or drill-down request, so that `med-api` bypasses my cached copy and fetches fresh rows immediately.
9. As a staff member viewing Vietnamese quantities, currency values, and percentages, I want `med-api` to reliably parse dot-grouped integers (`1.524`, `"  16.800.000 "`), comma-decimal numbers (`750.000,00`), and comma-decimal percentages (`38,15%` or decimal ratios like `0.3815` onto a `0..100` scale) into clean numeric fields while preserving leading-zero identifiers (`Mã Số Thuế` as 10-char text, `Mã`, `ID VT`, `Mã VT` with Vietnamese diacritics like `BỘ 001`), so that frontend math, sorting, and display are exact.

### Screen 4 — Quản Lý Thầu & Tiếp Liệu (`tenders`)

10. As a procurement officer, I want a single endpoint returning normalized **Gói thầu** summaries from `Thông tin gói thầu` alongside item rows from `Ban nhap thong tin VTTH`, so that the frontend can render KPIs, filter by **Phần** (`NS26`, `BG26`, `BK26`, `OD26`, `VT26`, `KK26`, `HC26`) or supplier, and export `.xlsx` locally.
11. As a procurement officer, I want `med-api` to disambiguate the duplicate `Giá trị các phần` headers in `Thông tin gói thầu` by column index, keep only valid contract rows (positive integer `STT` and non-empty **Phần**), and exclude supplier footer totals (`Việt Đông`, `Y khoa`, `Lê Lợi`), so that contract KPIs are never inflated by summary rows.
12. As a procurement officer, I want `med-api` to read `Ban nhap thong tin VTTH` items starting from row 5 while discarding the top summary row (row 4) and blank separator rows (rows 2–3), mapping supplier (col `A`), **Phần** (col `B`), **Mã** (col `C`), contract number (col `D`), unit (col `E`), requesting departments (col `F`), item description (col `G`), unit price (col `H`), awarded qty (col `I`), optional extra purchase (col `J`), call-off qty (col `K`), executed qty (col `L`), remaining qty (col `M`), and `% đã thực hiện` (col `N`), so that every field matches the real sheet.
13. As a procurement officer, I want each **Mã** item in Screen 4 to include the **Cảnh báo hết thầu** hook fields defaulted to `UNLINKED` (`null` alert quantity) until an external warning source is linked, so that the frontend renders a clean unlinked placeholder without blocking table display.

### Screen 2 — Quản Lý Kho Lẻ (`retail-warehouse`)

14. As a retail warehouse manager, I want an endpoint returning normalized **Kho Lẻ** item rows from `XNT_KHOLE` (header at row 6, columns `A:Z`, covering `ID VT`, item name, type, unit, unit price, opening/inbound balances, 12 clinical department columns `H:S`, returns, retail usage qty, usage value, closing stock, closing value, baseline `Tồn gốc KL`, and `STT`), while separating the `TỔNG CỘNG TOÀN VIỆN` summary row into KPI metadata, so that no summary row pollutes the item list.
15. As a retail warehouse manager, I want `loại vật tư` blank values normalized to `"Chưa phân loại"` and duplicate **ID VT** rows preserved with a unique composite `rowKey`, so that no item variant is silently merged or dropped.
16. As a retail warehouse manager, I want each row in `XNT_KHOLE` enriched with `totalAmountVnd` computed by summing `Giá trị sử dụng` (column `K`) from `nhap_su_dung kho le` matched by normalized **ID VT** (`XNT_KHOLE!A ↔ nhap_su_dung kho le!D`), optionally filtered by a `from`/`to` date range, so that cost totals accurately reflect net usage.
17. As a retail warehouse manager, I want a drill-down endpoint by **ID VT** returning all matching daily rows from `nhap_su_dung kho le` (date, voucher number, department, `Số lượng sử dụng` col `H`, `Số lượng xuất chưa hoàn` col `I`, unit price col `J`, `Giá trị sử dụng` col `K`, staff col `L`, untruncated `Ghi chú` col `M`, `Ma_DMC` col `N`, `Ten_danhmuc_DungChung` col `O`) along with extracted non-exclusive badges (`Da liễu`, `RHM`, `TMH`, **Tủ trực**) from column `M` plus the 12-department breakdown from `XNT_KHOLE`, so that **Khoa Ngũ Quan** sub-specialties and emergency cabinets are immediately visible.

### Screen 3 — Quản Lý Kho Chính (`main-warehouse`)

18. As a main warehouse keeper, I want an endpoint returning the 11 normalized columns of `TongHop` (`A:K`: **Mã VT**, **Tên dùng chung**, **Tên thương mại**, specification, unit, opening stock, inbound, outbound, closing stock, closing value `Giá trị tồn cuối`, and contract number), keyed by normalized **Mã VT**, so that Screen 3 matches the real `The_kho_dien_tu_CSDL` structure.
19. As a main warehouse keeper, I want each **Mã VT** row on Screen 3 enriched with **Cảnh báo date** (`nearestInboundExpiry` and 5-tier status: `NONE_LONG_TERM`, `EXPIRED`, `CRITICAL_3M`, `WARNING_6M`, `OK`) derived from the earliest valid `Hạn sử dụng` (`NhapKho!H`) matching normalized **Mã VT** (`TongHop!A == NhapKho!E`) while ignoring blanks and sentinel dates with year `>= 2050` (e.g., `31/12/2050`), plus 3-tier stock status (`OUT_OF_STOCK`, `LOW_STOCK`, `OK`), so that expiry and stockout risks stand out immediately.
20. As a main warehouse keeper, I want a drill-down endpoint by **Mã VT** that joins both `NhapKho` (matched on normalized `ID vật tư` col `E`, returning receipt history including **Lô date** col `G`, `Hạn sử dụng` col `H`, trimmed numeric cols `I:K`) and `XuatKho` (matched on normalized `ID VT` col `D`, even when lowercase like `ure019`), optionally filtered by date range or destination department, so that I can trace full batch provenance and dispatches for any **Mã VT**.

---

## Implementation Decisions

- **Runtime & Deployment Target (`$0` Edge):** `med-api` targets Cloudflare Workers Free (`10 ms` CPU/invocation, `128 MB` RAM) with no database bindings (no D1, KV, or R2). All HTTP adapters, Google Sheets calls, and pure domain services must minimize startup/per-request CPU overhead.
- **Module Layout:**
  - **Auth Module (`AuthModule`):** Provides `GoogleAuthGuard` (applied globally via `APP_GUARD` with a `@Public()` decorator opt-out for `/health/*`), `GoogleTokenVerifierPort` (implemented via Google `userinfo` / `tokeninfo` fetch + short-TTL token verification cache keyed by SHA-256 hash of the token), and `GET /api/v1/auth/me` returning the authenticated user and per-spreadsheet access probes.
  - **Sheets & Normalization Module (`SheetsModule`):** Provides `SheetFeedPort` (`fetchSheetRanges(accessToken, spreadsheetId, ranges)` returning typed discriminated results: `OK` with 2D string grids, `PERMISSION_DENIED` on Google 403/404, or `UNAUTHENTICATED` on 401), `GoogleSheetsFeedAdapter` using Google Sheets API v4 `spreadsheets.values.batchGet`, `SheetCachePort` backed by `@nestjs/cache-manager` (in-memory store with short TTL, cache keys strictly prefixed by `userId` (`sub`/`email`) + `spreadsheetId` + range, bypassed on `?refresh=true`), and a pure `vn-parser` utility module.
  - **Three Feature Modules:** `TendersModule` (Screen 4), `RetailWarehouseModule` (Screen 2), and `MainWarehouseModule` (Screen 3). Each separates a thin NestJS controller + pure domain service (taking parsed 2D grids / domain objects and returning clean DTOs) so domain logic has zero coupling to Express/Nest HTTP and can migrate to a lighter Worker adapter if `NestFactory.create()` cold starts ever exceed `10 ms` CPU.
- **Validation & Configuration:** Replace/migrate query and param validation to `zod` using NestJS 12's built-in `StandardSchemaValidationPipe` (removing `class-validator`/`class-transformer` overhead on new endpoints and keeping env validation in `zod` with added `SPREADSHEET_TENDERS_ID`, `SPREADSHEET_RETAIL_ID`, `SPREADSHEET_MAIN_ID`, and `CACHE_TTL_MS`).
- **API Contracts & Pagination:**
  - Screen list endpoints (`GET /api/v1/tenders`, `GET /api/v1/retail-warehouse`, `GET /api/v1/main-warehouse`) accept optional `refresh=true` (plus optional `from`/`to` date query params on `retail-warehouse`) and return `{ status: 'OK', items, kpis, meta }` or `{ status: 'PERMISSION_DENIED', spreadsheetId, screen, message }`. Full normalized item lists are returned for client-side search, filtering, sorting, UI pagination, and `.xlsx` export.
  - Drill-down endpoints (`GET /api/v1/retail-warehouse/:idVt/history`, `GET /api/v1/main-warehouse/:maVt/history`) accept optional `from`/`to` (and `department`) filters and return joined transaction arrays + summary totals or `PERMISSION_DENIED`.
- **Real Sheet Schema Alignments (from inspected Google Sheets):**
  - `Ban nhap thong tin VTTH`: headers at row 1, summary totals at row 4 (skip), item rows from row 5 (`A` supplier, `B` **Phần**, `C` **Mã**, `D` contract, `E` unit, `F` departments, `G` item name, `H` unit price, `I` awarded qty, `J` extra option, `K` call-off, `L` executed qty, `M` remaining qty, `N` `% đã thực hiện `).
  - `XNT_KHOLE`: header at row 6 (`A:Z`, 12 departments at `H:S`), `T` returns, `U` usage qty, `V` usage value, `W` closing qty, `X` closing value, `Y` baseline `01/10`, `Z` `STT`; `TỔNG CỘNG TOÀN VIỆN` extracted separately.
  - `nhap_su_dung kho le`: tab name contains spaces (`nhap_su_dung kho le`); `D` is **ID VT**, `G` department, `H` usage qty, `I` unreturned qty, `J` unit price, `K` `Giá trị sử dụng`, `M` `Ghi chú` (note badges `Da liễu`, `RHM`, `TMH`, **Tủ trực**), `N` `Ma_DMC`, `O` `Ten_danhmuc_DungChung`.
  - `TongHop`: `A:K` (**Mã VT**, **Tên dùng chung**, **Tên thương mại**, spec, unit, opening, inbound, outbound, closing, closing value formatted like `750.000,00`, contract number). `NhapKho` (`A:L`, trimmed headers `" Số lượng "`, `" Đơn giá "`, `" Thành tiền "`, `E` `ID vật tư`, `G` **Lô date**, `H` `Hạn sử dụng`) and `XuatKho` (`A:L`, `D` `ID VT` case-normalized).

*(Conceptual response & port shapes carried forward from agreed architecture; exact TypeScript files to be created during implementation):*

```text
SheetFetchResult =
  | { status: 'OK'; ranges: Record<string, string[][]> }
  | { status: 'PERMISSION_DENIED'; spreadsheetId: string; reason: 'FORBIDDEN' | 'NOT_FOUND' }
  | { status: 'UNAUTHENTICATED' }
```

---

## Testing Decisions

- **Test Philosophy:** Test only observable behavior across high-level public seams using Vitest and `supertest`. Never mock internal domain helpers (`vn-parser`, service methods) or assert against internal implementation details; test fixtures should mirror real anonymized slices from the three inspected Google Spreadsheets.
- **Primary Seam (`HTTP → AppModule` via `supertest`):**
  - Extend the pattern in `med-api/test/app.e2e-spec.ts` (`Test.createTestingModule({ imports: [AppModule] })` + `configureApp(app)`), overriding only `SheetFeedPort` and `GoogleTokenVerifierPort` with deterministic in-memory fakes.
  - Covers end-to-end: `GoogleAuthGuard` (`401` on missing/expired token), `GET /api/v1/auth/me` permission matrix, `StandardSchemaValidationPipe` (`zod` `400` validation errors), Vietnamese number/date/`%` parsing, Screen 4/2/3 transformations and cross-sheet joins, `PERMISSION_DENIED` isolation per spreadsheet, and per-user cache isolation + `?refresh=true`.
- **Secondary Thin Adapter Seam (`fetch` boundary):**
  - Focused unit specs for `GoogleSheetsFeedAdapter` and `GoogleTokenVerifierAdapter` stubbing only `globalThis.fetch` to verify `batchGet` request formatting and HTTP `200`/`401`/`403`/`404` status mapping.
- **Prior Art:** `med-api/test/app.e2e-spec.ts` (full `AppModule` + `supertest` setup), `med-api/src/common/throttler/edge-throttler.storage.spec.ts`, and `med-api/src/tenders/tenders.service.spec.ts`.

---

## Out of Scope

- **Screen 1 (`Dashboard Tổng Quan`):** Deferred to a future spec once Screens 2, 3, and 4 are live.
- **Frontend UI & Client-Side `.xlsx` Exporter:** Covered separately in the frontend repository/app (though API contracts here provide the exact normalized JSON needed by the frontend).
- **Database Persistence / Scheduled Sync:** No D1, KV, R2, or Cron jobs in Phase 1.
- **Google Sheet Write-Back:** `med-api` requests `spreadsheets.readonly` scope only and performs zero mutations.
- **External `Cảnh báo hết thầu` Sheet Integration:** Kept as an unlinked hook (`UNLINKED`) until the user supplies that sheet schema.

---

## Further Notes

- **Security Hygiene Reminder:** Ensure the replica Tender spreadsheet (`1QmB3KH6T9HgNcDZaEAGRXItu4qmh0EMtef3eGl_9mOg`) is switched back from public view to private sharing once schema validation is complete.
- **Workers Free Cold-Start Guardrail:** During implementation, measure `createNestHttpServer` + request CPU time under `wrangler dev` / Cloudflare Free tier; if NestJS bootstrap approaches `10 ms` CPU, swap only the Worker HTTP adapter/bootstrap while preserving the pure domain services unchanged (per ADR-0002).
