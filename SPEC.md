# Technical & Functional Specification — Medical Inventory & Tender Tracking System (Screens 2, 3, 4)

> **Status:** Ready for engineering planning (`SPEC.md` synthesized from `PLAN_NGHIEP_VU.md`).  
> **Scope:** Covers **Screen 2 (Quản Lý Kho Lẻ)**, **Screen 3 (Quản Lý Kho Chính)**, and **Screen 4 (Quản Lý Thầu & Tiếp Liệu)**. **Screen 1 (Dashboard Tổng Quan)** is intentionally deferred and listed under Out of Scope.

---

## Problem Statement

Medical inventory staff at the hospital currently manage tenders, main warehouse stock, and retail warehouse usage across multiple separate Google Spreadsheets and tabs (`Thông tin gói thầu`, `Ban nhap thong tin VTTH`, `XNT_KHOLE`, `nhap_su_dung_kho_le`, `TongHop`, `NhapKho`, `XuatKho`). Because data lives in wide matrices (up to 25 department columns), relies on manual sheet formulas, contains inconsistent formatting (dot-separated Vietnamese numbers, mixed uppercase/lowercase item IDs, leading-zero tax IDs, whitespace-padded headers, and `31/12/2050` sentinel expiry dates), staff cannot quickly:

1. Track tender execution progress (`% đã thực hiện`, `Còn lại thầu`), filter dynamically by custom percentage thresholds and suppliers, or export filtered item catalogs to Excel.
2. Inspect retail warehouse item usage across 18 departments without horizontal scrolling, view daily issue/return (`Xuất`/`Hoàn`) history with net usage value, or distinguish sub-specialties (`Da liễu`, `RHM`, `TMH`) and emergency cabinets (`Tủ trực`) inside `Khoa Ngũ Quan`.
3. Monitor main warehouse inventory balances alongside near-expiry alerts (`Cảnh báo date`) and drill down into both inbound receiving batches (`NhapKho`) and outbound dispatches (`XuatKho`) for a single item.

---

## Solution

Provide a read-only multi-screen operational dashboard (4 main screens in navigation, with Screens 2, 3, and 4 specified here) backed by a unified Google Sheet ingestion, normalization, and cross-sheet join layer:

- **Screen 4 — Quản Lý Thầu & Tiếp Liệu:** Combines contract/package summaries (`Thông tin gói thầu`) with item-level tender tracking (`Ban nhap thong tin VTTH`), adds a placeholder/lookup column for `Cảnh báo hết thầu`, supports keyword search + dynamic `%` threshold filtering + supplier filtering, and exports filtered catalogs or full tables to `.xlsx`.
- **Screen 2 — Quản Lý Kho Lẻ:** Displays a compact 8-column main table from `XNT_KHOLE` (`A:Y`) joined via `ID VT` (`A ↔ D`) to `nhap_su_dung_kho_le` (`Tổng tiền = SUM(cột K)`), and opens a 2-part drill-down drawer showing daily `Xuất (H)` / `Hoàn (I)` / `Giá trị sử dụng (K)` history with highlighted `Ghi chú (P)` badges (`Da liễu`, `RHM`, `TMH`, `Tủ trực`) alongside the 18-department distribution (`G:X`).
- **Screen 3 — Quản Lý Kho Chính:** Displays a single unified table from `TongHop` (`A:K`) enriched with 4-tier expiry alerts (`Cảnh báo date`) derived from `NhapKho!H` (`Hạn sử dụng`) and stock status badges, and opens a 2-tab drill-down drawer showing full `NhapKho` receiving history and `XuatKho` dispatch history for the selected `Mã VT`.

All numeric quantities and VND currency values across tables, KPI cards, and drill-downs are normalized for computation and consistently formatted with Vietnamese thousand-separator dots (`.`).

---

## User Stories

### Screen 4 — Quản Lý Thầu & Tiếp Liệu

1. As a procurement officer, I want to see summary KPIs from `Thông tin gói thầu` (total tender packages, total contract value in dot-formatted VND, and total tracked VTTH items), so that I can assess overall contract status at a glance.
2. As a procurement officer, I want to inspect contract metadata grouped or filtered by package code (`NS26`, `BG26`, `BK26`, `OD26`, `VT26`, `KK26`, `HC26`) and supplier (`Đơn vị cung cấp`), so that I can verify contract numbers and remaining values without parsing footer summary rows.
3. As a procurement officer, I want to view the 7-column item tender table (`Mã`, `Đơn vị tính`, `Danh mục và đơn vị cung cấp`, `Số lượng trúng thầu`, `% đã thực hiện`, `Còn lại thầu`, `Cảnh báo hết thầu`) sourced from `Ban nhap thong tin VTTH`, so that I can monitor item-level contract fulfillment.
4. As a procurement officer, I want a dedicated `Cảnh báo hết thầu` column mapped by `Mã` to an external warning sheet (showing a clear unlinked placeholder state until configured), so that I can spot items approaching tender exhaustion.
5. As a procurement officer, I want to search items by `Mã` or keywords inside `Danh mục và đơn vị cung cấp` (case-insensitive and Vietnamese accent-insensitive), so that I can locate specific supplies immediately.
6. As a procurement officer, I want a dedicated dynamic percentage filter control on `% đã thực hiện` where I can choose an operator (`>=`, `<=`, `>`, `<`, `=`, or range `Từ % – Đến %`) and type any numeric percentage threshold plus reset it quickly, so that I can isolate items at any arbitrary completion level.
7. As a procurement officer, I want to filter items by a unique list of `Đơn vị cung cấp` combined (`AND`) with keyword search and the dynamic `%` filter, so that I can review all near-exhaustion items for a single vendor.
8. As a procurement officer, I want to sort the tender table by `Mã`, `Số lượng trúng thầu`, `% đã thực hiện`, `Còn lại thầu`, and `Cảnh báo hết thầu`, so that I can prioritize urgent items first.
9. As a procurement officer, I want to export the currently filtered tender rows to `.xlsx` in either full mode (`STT` + 7 columns) or compact catalog mode (`STT`, `Mã`, `Đơn vị tính`, `Danh mục và đơn vị cung cấp`) with `Mã` and `Đơn vị tính` preserved as text, so that I can use the catalog directly for ordering or reporting.

### Screen 2 — Quản Lý Kho Lẻ

10. As a retail warehouse manager, I want to see top-level KPIs (`Tổng danh mục`, `Tổng số lượng xuất` from `TỔNG CỘNG TOÀN VIỆN`, and `Tổng giá trị sử dụng` in dot-formatted VND), so that I can track total retail consumption volume and cost.
11. As a retail warehouse manager, I want the main table to display a compact 8-column view (`ID VT`, `Tên danh mục dùng chung`, `Đơn vị tính`, `Loại vật tư, hóa chất`, `Mã danh mục BHYT`, `Quy cách`, `Tổng cộng`, `Tổng tiền`) instead of 25 horizontal columns, so that I can scan items comfortably on one screen.
12. As a retail warehouse manager, I want every row in `XNT_KHOLE` (`A:Y`) preserved—even when `ID VT` repeats across rows with different names or units—so that no catalog variation is silently merged or lost.
13. As a retail warehouse manager, I want `Tổng tiền` on each main-table row to equal `SUM(cột K — Giá trị sử dụng)` from `nhap_su_dung_kho_le` matched by `ID VT` (`XNT_KHOLE!A = nhap_su_dung_kho_le!D`) within the active date filter, so that return adjustments (`Hoàn`) are already reflected in cost totals.
14. As a retail warehouse manager, I want to click any item row (`Tên danh mục dùng chung`) to open a drill-down drawer showing daily transaction history from `nhap_su_dung_kho_le` (`Ngày tháng`, `Khoa / Phòng`, `SL Xuất` from `H`, `SL Hoàn` from `I`, `Thực dùng = H - I`, `Giá trị sử dụng` from `K`, and `Ghi chú` from `P`), so that I can audit exact daily movements and returns.
15. As a retail warehouse manager, I want `Ghi chú` (`cột P`) in the drill-down history to be rendered in full without truncation and visually highlighted with distinct badges for `Da liễu`, `RHM`, `TMH` (under `Khoa Ngũ Quan`) and `Tủ trực`, so that specialty usage and emergency cabinet allocations are immediately visible.
16. As a retail warehouse manager, I want a second section/tab inside the drill-down drawer showing the 18-department distribution (`G:X` of `XNT_KHOLE`) with percentage share, total cost per department, a toggle to hide zero-usage departments, and a sub-breakdown of `Khoa Ngũ Quan` (`Da liễu`, `RHM`, `TMH`, `Tủ trực`), so that I can compare consumption across all departments.
17. As a retail warehouse manager, I want to search by `ID VT`, `Tên danh mục dùng chung`, or `Mã danh mục BHYT`, filter by `Loại vật tư, hóa chất` (normalizing blanks to `Chưa phân loại`), filter by one or more departments, filter by date range (`Từ ngày – Đến ngày`), and toggle hiding zero-total rows (`Tổng cộng = 0`), so that I can focus strictly on relevant active items.
18. As a retail warehouse manager, I want to export filtered Screen 2 data to `.xlsx` in three modes—compact summary table, full 25-column department matrix (`A:Y` + `Tổng tiền`), or item-level `Xuất/Hoàn` history (preserving full `cột P` notes)—so that I can share reports cleanly across teams.

### Screen 3 — Quản Lý Kho Chính

19. As a main warehouse keeper, I want to view top KPI cards summarizing total item/lot rows, total stock value (`SUM(Thành tiền)` in dot-formatted VND), count of expired or near-expiry items (`<= 3 tháng`), and count of out-of-stock items (`Tồn cuối <= 0`), so that I can spot stock and expiry risks right away.
20. As a main warehouse keeper, I want a single main inventory table displaying the 11 columns (`A:K`) of `TongHop` (`Mã VT`, `Tên VT`, `ĐVT`, `Số Lô`, `Hạn Dùng`, `Tồn đầu`, `Nhập`, `Xuất`, `Tồn cuối`, `Đơn giá`, `Thành tiền`) alongside derived `Cảnh báo date` and `Trạng thái Tồn kho` columns, so that I have a complete view of balances and risks.
21. As a main warehouse keeper, I want `Mã VT` values preserved as case-normalized text strings (supporting alphanumeric codes, numeric-only codes, and Vietnamese characters like `BỘ 001`) and rows keyed by `Mã VT + Số Lô` rather than item name, so that distinct variants sharing the same name remain separate.
22. As a main warehouse keeper, I want `Cảnh báo date` to read `Hạn sử dụng` from `NhapKho` column `H` (matched by normalized `Mã VT`), ignore blank dates or sentinel long-term dates (`>= 2050` such as `31/12/2050`), pick the earliest valid expiry date if multiple lots exist, and classify into 5 clear states (`Không áp dụng / Dài hạn`, `Đã hết hạn`, `Cận date <= 3 tháng`, `Sắp hết hạn 3–6 tháng`, `Còn hạn`), so that equipment without real expiry never triggers false alarms.
23. As a main warehouse keeper, I want to click any item name in `TongHop` column `B` (`Tên VT`) to open a 2-tab drill-down drawer showing both inbound receiving history (`NhapKho`, columns `A:L`) and outbound dispatch history (`XuatKho`, columns `A:L`), so that I can trace full batch provenance and destination departments (`Kho lẻ tây y`, `Kho lẻ nội trú`, clinical wards).
24. As a main warehouse keeper, I want the `NhapKho` and `XuatKho` drill-down tabs to join reliably even when `XuatKho` writes `ID VT` in lowercase (e.g., `ure019`) while `TongHop` and `NhapKho` write uppercase (`URE019`), and to display per-tab totals plus filters by destination department and date range, so that no history rows are missed due to casing differences.
25. As a main warehouse keeper, I want to search by `Mã VT`, `Tên VT`, or `Số Lô`, filter by `Cảnh báo date` tier and stock status (`Hết hàng`, `Dưới định mức`, `Còn tồn`), sort by earliest expiry / `Tồn cuối` / `Thành tiền`, and export either the filtered main table or each drill-down history tab to `.xlsx` with `Mã VT` and `Số Lô` preserved as text, so that audits and stocktaking run smoothly.

---

## Implementation Decisions

### Architectural Seam & Module Boundaries

- **Single High-Level Testing Seam (`SheetFeedPort` → `InventoryDashboardService`):**
  All Google Sheet / CSV ingestion sits behind a single read-only port (`SheetFeedPort`) that returns raw 2D string grids per named sheet. All sanitization, cross-sheet joining, alert classification, dynamic filtering, KPI aggregation, drill-down shaping, and Excel workbook generation live inside pure domain services (`InventoryDashboardService` + `ExcelExportService`) with zero direct dependency on Google Apps Script or HTTP transport during unit/integration testing.
- **No Write-Back Operations:** The system is strictly read-only relative to all source spreadsheets; dynamic filters operate solely in application memory over loaded/cached datasets.

### Data Ingestion & Sanitization Rules

- **Header Normalization:** Trim leading and trailing whitespace on all column headers before indexing (specifically required for `NhapKho` columns `I: Số lượng `, `J: Đơn giá `, `K: Thành tiền `).
- **Duplicate Header Handling (`Thông tin gói thầu`):** Column `Giá trị các phần` appears twice (column index 6 and 15); map columns by explicit column index or disambiguated positional schema rather than naive header-name dictionary overwrites.
- **Row Filtering & Footer Exclusion:**
  - `Thông tin gói thầu`: Keep only rows where `STT` parses as a positive integer and `Phần` is non-empty; discard blank rows and bottom-right supplier total rows (`Việt Đông`, `Y khoa`, `Lê Lợi`).
  - `XNT_KHOLE`: Read headers at row 6 (`A6:Y6`), item rows from row 7 upward until blank separator rows, and extract `TỔNG CỘNG TOÀN VIỆN` separately as a summary check rather than a line item.
  - `NhapKho` / `XuatKho`: Skip trailing blank rows whose numeric cells contain only spaces (`"  "`).
- **Identifier & Key Normalization:**
  - Preserve `Mã Số Thuế` as a 10-character zero-padded string when Google Sheets strips leading zeros (`500391288` → `0500391288`).
  - Preserve `Mã VT`, `ID VT`, `ID vật tư`, `Số Lô`, and `Mã` as trimmed strings; when joining across sheets (`TongHop!A` ↔ `NhapKho!E` ↔ `XuatKho!D`), compare using `.trim().toUpperCase()` while retaining Vietnamese diacritics (e.g., `BỘ 001`).
  - Key display rows uniquely by composite identity (`rowIndex` or `code + name + unit` / `code + lot`) so duplicate codes in `XNT_KHOLE` (`DMC013`, `DMC050`, `DMC055`) or shared names in `TongHop` (`BOM020`/`BOM032`/`BOM036`) are never collapsed.
- **Vietnamese Numeric & Date Parsing / Formatting:**
  - Strip surrounding whitespace and dot thousand separators (`2.089.681.950`, `1.524`, `  16.800.000 `) to parse exact numbers; format all rendered quantities and VND amounts with dot `.` thousand separators (never commas `,` or unseparated digits).
  - Normalize `% đã thực hiện` whether represented as a decimal ratio (`0.75`) or percentage string (`"75%"`) onto a canonical `0–100` numeric scale before dynamic operator evaluation (`>=`, `<=`, `>`, `<`, `=`, range).
  - Parse all dates strictly as `DD/MM/YYYY`; treat empty dates or years `>= 2050` (including `31/12/2050`) as `NOT_APPLICABLE` for expiry warnings.
  - Surface formula errors (`#N/A`, `#VALUE!`, `#REF!`) at cell/row level without failing the entire table load.

### Core Domain Shapes (Conceptual Contracts)

```text
TenderItemRow (Screen 4):
  code: string
  unit: string
  catalogAndSupplier: string
  awardedQty: number
  executedPercent: number          // canonical 0..100
  remainingQty: number
  exhaustionAlertQty: number | null // null => unlinked placeholder ("Chưa liên kết")
  exhaustionAlertStatus: "NORMAL" | "WARNING" | "EXHAUSTED" | "UNLINKED"

RetailStockRow (Screen 2):
  rowKey: string
  idVt: string                     // XNT_KHOLE!A -> joins nhap_su_dung_kho_le!D
  name: string
  unit: string
  category: string                 // blank -> "Chưa phân loại"
  bhytCode: string
  spec: string
  deptQuantities: Record<Department18, number>
  totalQty: number                 // XNT_KHOLE!Y
  totalAmountVnd: number           // SUM(nhap_su_dung_kho_le!K) for idVt in date range

RetailHistoryEntry (Screen 2 Drill-down):
  date: string                     // DD/MM/YYYY
  department: string
  issuedQty: number                // nhap_su_dung_kho_le!H
  returnedQty: number              // nhap_su_dung_kho_le!I
  netQty: number                   // issuedQty - returnedQty
  usageValueVnd: number            // nhap_su_dung_kho_le!K
  note: string                     // nhap_su_dung_kho_le!P (untruncated)
  noteBadges: Array<"Da liễu" | "RHM" | "TMH" | "Tủ trực">

MainStockRow (Screen 3):
  rowKey: string
  maVt: string                     // TongHop!A -> joins NhapKho!E and XuatKho!D
  tenVt: string                    // TongHop!B (drill-down trigger)
  unit: string
  lotNumber: string
  expiryDate: string | null        // TongHop!E
  openingQty: number
  inboundQty: number
  outboundQty: number
  closingQty: number
  unitPriceVnd: number
  totalValueVnd: number
  nearestInboundExpiry: string | null // min valid NhapKho!H for normalized maVt
  expiryAlertTier: "NONE_LONG_TERM" | "EXPIRED" | "CRITICAL_3M" | "WARNING_6M" | "OK"
  stockAlertTier: "OUT_OF_STOCK" | "LOW_STOCK" | "OK"
```

### Cross-Sheet Join & Alert Contracts

- **Screen 4 Lookup Hook:** `Cảnh báo hết thầu` joins by normalized `Mã` to an external source sheet; until wired, UI renders `-` / `Chưa liên kết` without blocking table rendering or Excel export.
- **Screen 2 Drill-Down & Note Highlighting:** Matching `nhap_su_dung_kho_le!D` against `XNT_KHOLE!A` drives both `Tổng tiền` (`SUM(K)`) and the daily `Xuất/Hoàn` history list. Keyword detection on `cột P` extracts non-exclusive badges for `Da liễu`, `RHM`, `TMH`, and `Tủ trực` (case-insensitive, accent-aware/insensitive matching) and renders full text without ellipsis truncation.
- **Screen 3 Expiry & Dual-Tab Drill-Down:** `Cảnh báo date` scans all `NhapKho` rows matching normalized `Mã VT` (`TongHop!A == NhapKho!E`), discards blank or `>= 2050` values in `NhapKho!H`, selects the earliest remaining date relative to the evaluation date, and classifies into:
  - `EXPIRED`: `expiry <= today` and `Tồn cuối > 0`
  - `CRITICAL_3M`: `1..90` days (or `<= 3 months`)
  - `WARNING_6M`: `> 3 months` and `<= 6 months`
  - `OK`: `> 6 months` and year `< 2050`
  - `NONE_LONG_TERM`: no valid date or year `>= 2050`
- **Excel Export Rules:** All `.xlsx` exports honor the currently active search/filter/sort state, force text cell types on identifiers (`Mã`, `ID VT`, `Mã VT`, `Số Lô`, `Đơn vị tính`, `Mã Số Thuế`), apply numeric/percentage formatting to quantities, amounts, and `%`, bold headers, and auto-fit column widths.

---

## Testing Decisions

- **Testing Philosophy:** Test only observable external behavior across the single high-level seam (`SheetFeedPort` input grids → rendered screen models, filtered/sorted row outputs, drill-down payloads, alert tiers, KPI totals, and exported `.xlsx` cell contents/types), never internal helper implementation details.
- **Modules Under Test:**
  1. **Sanitization & Parsing Suite:** Validates Vietnamese dot-separated number parsing/formatting, `%` normalization (`0.75` vs `"75%"`), `DD/MM/YYYY` parsing, `>= 2050` exclusion, trimmed headers (`" Số lượng "`), trailing space-only rows, duplicate header indexing (`Thông tin gói thầu`), and zero-padded `Mã Số Thuế`.
  2. **Screen 4 Aggregation & Filter Suite:** Validates exclusion of supplier footer rows, unlinked `Cảnh báo hết thầu` fallback, case/accent-insensitive keyword search, dynamic `%` operators (`>=`, `<=`, `>`, `<`, `=`, range) combined (`AND`) with supplier filters, and `.xlsx` export in both full and compact-catalog modes.
  3. **Screen 2 Join & Drill-Down Suite:** Validates preservation of duplicate `ID VT` / `Mã DMC` rows (`DMC013`, `DMC050`, `DMC055`), `Chưa phân loại` normalization, zero-row toggle (`88` zero rows), `ID VT` join (`A ↔ D`) computing `Tổng tiền = SUM(K)`, and drill-down badge extraction (`Da liễu`, `RHM`, `TMH`, `Tủ trực`) + 18-department matrix `.xlsx` export.
  4. **Screen 3 Expiry & Dual-History Suite:** Validates case-insensitive `Mã VT` join (`ure019` ↔ `URE019`) and diacritic retention (`BỘ 001`), multi-lot earliest-date selection from `NhapKho!H` ignoring `31/12/2050`, all 5 expiry alert tiers and 3 stock tiers, 2-tab `NhapKho` + `XuatKho` drill-down aggregation, and `.xlsx` text preservation for `Mã VT` and `Số Lô`.
- **Prior Art:** There are no existing automated tests or implementation code in the repository yet (greenfield specification phase); the test fixtures should be constructed directly from anonymized slices of the 4 observed CSV datasets.

---

## Out of Scope

- **Screen 1 (`Dashboard Tổng Quan`):** Deferred to a subsequent specification phase (including cross-department comparison charts and hospital-wide trend curves).
- **Technology Stack & Hosting Choice:** Selection between Google Apps Script Web App vs. standalone frontend/backend (e.g., NestJS + React/Next.js) is intentionally excluded from this functional spec.
- **Unprovided External Sheet Schemas:**
  - Exact source sheet, lookup formula, and threshold rule for Screen 4 `Cảnh báo hết thầu`.
  - Exact column headers/positions for `Ban nhap thong tin VTTH`, `nhap_su_dung_kho_le` date/department columns, and `TongHop` (`A:K`) (currently specified using confirmed schemas/placeholders pending verification).
- **Spreadsheet Mutation / Write-Back:** Creating, editing, or approving purchase orders, stock receipts, or stock issues directly back into Google Sheets.
- **Authentication & Role-Based Access Control:** User login, per-department permission scoping, and audit logging.

---

## Further Notes

- **Observed Data Quirks to Guard Against During Implementation:**
  - `Thông tin gói thầu`: Duplicate `Giá trị các phần` headers; row 3 `năm 2025` typo; `Quyết định phê duyệt KQLCNT (BV)` auto-incremented years (`2027`–`2032`); missing leading zeros on `Mã Số Thuế`; summary totals sitting in columns 20–21 (`Việt Đông`, `Y khoa`, `Lê Lợi`).
  - `TONG_HOP_DMC_KHOA` / `XNT_KHOLE`: 277 item rows with 88 zero-total rows, 13 blank category rows, duplicate `Mã DMC` entries (`DMC013`, `DMC050`, `DMC055`), leading spaces in item names, and `Mã DMC` vs `ID VT` distinction (`ID VT` joins Screen 2, while `Ma_DMC` links downstream analytics).
  - `NhapKho` & `XuatKho`: Trailing space-padded empty rows, leading/trailing spaces around `NhapKho` headers (`" Số lượng "`, `" Đơn giá "`, `" Thành tiền "`) and numeric strings (`"  1.300 "`), lowercase `ID VT` values in `XuatKho` (`ure019`, `ban057`) vs uppercase in `NhapKho`/`Báo Cáo Quý`, and `31/12/2050` sentinel dates in `NhapKho!H` and `Báo Cáo Quý`.
- **Suggested Next Step:** Confirm whether the proposed single architectural seam (`SheetFeedPort` → `InventoryDashboardService` + `ExcelExportService`) matches expectations, and optionally provide `TongHop` / `Ban nhap thong tin VTTH` / `nhap_su_dung_kho_le` CSV headers before starting implementation or adding Screen 1 (`Dashboard Tổng Quan`).
