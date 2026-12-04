# 03: Screen 2 (Retail Warehouse) List, ID VT Cost Join & Column M Drill-Down

**What to build:** Complete Screen 2 (**Kho Lẻ**) API reading `XNT_KHOLE` (`A6:Z`) and `nhap_su_dung kho le` (note the space in the tab name) from the retail spreadsheet. Calling `GET /api/v1/retail-warehouse` (with optional `from`/`to` dates and `refresh=true`) returns normalized item balances across 12 clinical departments, top-level KPIs extracted from `TỔNG CỘNG TOÀN VIỆN`, and `totalAmountVnd` aggregated from `nhap_su_dung kho le!K` matched by **ID VT**. Calling `GET /api/v1/retail-warehouse/:idVt/history` returns daily issue/unreturned rows joined by **ID VT**, untruncated `Ghi chú` from column `M` with extracted badges (`Da liễu`, `RHM`, `TMH`, **Tủ trực** for **Khoa Ngũ Quan** and emergency cabinets), and the 12-department distribution.

**Blocked by:** 02 (Screen 4 (Tenders) Endpoints & Vietnamese Parsing Foundation)

**Status:** ready-for-agent

- [ ] `XNT_KHOLE` parser reads headers at row 6 (`A:Z`, trimming padded headers like `" Giá trị sử dụng "`), normalizes blank `Loại vật tư` to `"Chưa phân loại"`, separates `TỔNG CỘNG TOÀN VIỆN` into KPI metadata, and preserves duplicate **ID VT** rows via unique composite `rowKey`.
- [ ] `nhap_su_dung kho le` parser reads the exact space-named tab (`nhap_su_dung kho le`), joins `D` (**ID VT**) against `XNT_KHOLE!A` (case/whitespace normalized), sums column `K` (`Giá trị sử dụng`) within optional `from`/`to` dates (`DD/MM/YYYY`) into `totalAmountVnd`, and extracts non-exclusive badges (`Da liễu`, `RHM`, `TMH`, **Tủ trực**) from column `M` (`Ghi chú`, untruncated).
- [ ] `GET /api/v1/retail-warehouse` and `GET /api/v1/retail-warehouse/:idVt/history` validate query/path parameters via `zod` (`StandardSchemaValidationPipe`), isolate per-user `@nestjs/cache-manager` caches (`?refresh=true` supported), and return structured `PERMISSION_DENIED` payloads on 403/404 without crashing other screens.
- [ ] Pure domain service logic is decoupled from HTTP and verified end-to-end via `supertest` against `AppModule` using real-shape slices from `XNT_KHOLE` and `nhap_su_dung kho le`.
- [ ] Follow `nestjs-best-practices` (DI injection tokens, feature-module isolation, constructor injection, error handling, caching) while using `zod` (`StandardSchemaValidationPipe` per `AGENTS.md`) instead of `class-validator`.
