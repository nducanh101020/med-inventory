# 04: Screen 3 (Main Warehouse) TongHop Table, Expiry Alerts & Dual-Tab Drill-Down

**What to build:** Complete Screen 3 (**Kho Chính**) API reading `TongHop` (`A:K`), `NhapKho` (`A:L`), and `XuatKho` (`A:L`) from `The_kho_dien_tu_CSDL`. Calling `GET /api/v1/main-warehouse` (with optional `refresh=true`) returns the 11 normalized columns of `TongHop` keyed by **Mã VT** (**Tên dùng chung**, **Tên thương mại**, specification, unit, opening/inbound/outbound/closing stock, closing value `Giá trị tồn cuối` e.g. `750.000,00`, contract number) enriched with 5-tier **Cảnh báo date** (`NONE_LONG_TERM`, `EXPIRED`, `CRITICAL_3M`, `WARNING_6M`, `OK`) from `NhapKho!H` and 3-tier stock status. Calling `GET /api/v1/main-warehouse/:maVt/history` (with optional `from`/`to` and `department`) joins inbound **Lô date** receipts from `NhapKho` (`E: ID vật tư`) and outbound dispatches from `XuatKho` (`D: ID VT`).

**Blocked by:** 02 (Screen 4 (Tenders) Endpoints & Vietnamese Parsing Foundation)

**Status:** ready-for-agent

- [ ] `TongHop` parser reads `A:K`, trims identifiers while preserving Vietnamese diacritics (`BỘ 001`), parses comma-decimal currency (`750.000,00`), and keys rows by normalized **Mã VT** (`.trim().toUpperCase()`).
- [ ] `NhapKho` and `XuatKho` parsers trim whitespace-padded headers (`" Số lượng "`, `" Đơn giá "`, `" Thành tiền "`), skip trailing space-only blank rows, and join across `TongHop!A ↔ NhapKho!E ↔ XuatKho!D` case-insensitively (e.g., matching `ure019` to `URE019`).
- [ ] **Cảnh báo date** selects the earliest valid `Hạn sử dụng` in `NhapKho!H` per normalized **Mã VT**, ignores blanks and sentinel dates with year `>= 2050` (e.g., `31/12/2050`), and classifies into `NONE_LONG_TERM`, `EXPIRED` (with `Tồn cuối kỳ > 0`), `CRITICAL_3M`, `WARNING_6M`, and `OK`, alongside 3-tier stock status (`OUT_OF_STOCK`, `LOW_STOCK`, `OK`).
- [ ] `GET /api/v1/main-warehouse` and `GET /api/v1/main-warehouse/:maVt/history` validate inputs via `zod` (`StandardSchemaValidationPipe`), isolate per-user caches (`?refresh=true`), and return structured `PERMISSION_DENIED` payloads on 403/404.
- [ ] Pure domain service logic is decoupled from HTTP and verified end-to-end via `supertest` against `AppModule` using real-shape slices from `TongHop`, `NhapKho`, and `XuatKho`.
- [ ] Follow `nestjs-best-practices` (DI injection tokens, feature-module isolation, constructor injection, error handling, caching) while using `zod` (`StandardSchemaValidationPipe` per `AGENTS.md`) instead of `class-validator`.
