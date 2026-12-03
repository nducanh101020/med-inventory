# Graph Report - Med Iventory  (2026-12-03)

## Corpus Check
- Corpus is ~28,019 words - fits in a single context window. You may not need a graph.

## Summary
- 31 nodes · 34 edges · 8 communities (5 shown, 3 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Screen 4 Tender Tracking
- Grill-Me Agent Config
- Screen 2 Retail Warehouse
- Screen 3 Main Warehouse
- System Spec & Architecture Seam
- System Spec & Architecture Seam
- Grill-Me Skill Docs
- Repo Overview

## God Nodes (most connected - your core abstractions)
1. `Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu` - 5 edges
2. `Màn Hình 2: Quản Lý Kho Lẻ` - 5 edges
3. `Màn Hình 3: Quản Lý Kho Chính` - 5 edges
4. `Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard)` - 4 edges
5. `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` - 4 edges
6. `interface` - 3 edges
7. `Sheet Ban nhap thong tin VTTH (6 Cột Gốc)` - 3 edges
8. `Sheet XNT_KHOLE (25 Cột A:Y, Khóa A = ID VT)` - 3 edges
9. `Sheet nhap_su_dung_kho_le (Cột D=ID VT, H=Xuất, I=Hoàn, K=Giá trị, P=Ghi chú)` - 3 edges
10. `Sheet TongHop (11 Cột A:K, Khóa A = Mã VT, Drill-down Cột B)` - 3 edges

## Surprising Connections (you probably didn't know these)
- `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` --conceptually_related_to--> `Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu`  [INFERRED]
  SPEC.md → PLAN_NGHIEP_VU.md
- `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` --conceptually_related_to--> `Màn Hình 2: Quản Lý Kho Lẻ`  [INFERRED]
  SPEC.md → PLAN_NGHIEP_VU.md
- `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` --conceptually_related_to--> `Màn Hình 3: Quản Lý Kho Chính`  [INFERRED]
  SPEC.md → PLAN_NGHIEP_VU.md
- `SPEC: Medical Inventory & Tender Tracking (Screens 2, 3, 4)` --references--> `Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard)`  [EXTRACTED]
  SPEC.md → PLAN_NGHIEP_VU.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Screen 3 Main Warehouse Pipeline** — plan_nghiep_vu_sheet_tonghop, plan_nghiep_vu_sheet_nhapkho, plan_nghiep_vu_sheet_xuatkho, plan_nghiep_vu_canh_bao_date_nhapkho_h [EXTRACTED 1.00]
- **Spec Ingestion-to-Export Architecture** — spec_sheetfeedport_seam, spec_inventory_dashboard_service, spec_excel_export_service, spec_domain_contracts [EXTRACTED 1.00]

## Communities (8 total, 3 thin omitted)

### Community 0 - "Screen 4 Tender Tracking"
Cohesion: 0.33
Nodes (6): Sheet Ban nhap thong tin VTTH (6 Cột Gốc), Bộ Lọc Tìm Kiếm, Phần Trăm Động & NCC, Cột 7: Cảnh báo hết thầu (Lookup theo Mã), Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu, Sheet Thông tin gói thầu (7 Phần, 3 NCC), Nghiệp Vụ Xuất Excel Từ Dữ Liệu Cột Danh Mục

### Community 1 - "Grill-Me Agent Config"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 2 - "Screen 2 Retail Warehouse"
Cohesion: 0.60
Nodes (5): Bộ Lọc, Ẩn Dòng = 0 & Xuất Excel 3 Chế Độ (Màn Hình 2), Drill-down Lịch Sử Xuất/Hoàn & Highlight Cột P (Da liễu, RHM, TMH, Tủ trực), Màn Hình 2: Quản Lý Kho Lẻ, Sheet nhap_su_dung_kho_le (Cột D=ID VT, H=Xuất, I=Hoàn, K=Giá trị, P=Ghi chú), Sheet XNT_KHOLE (25 Cột A:Y, Khóa A = ID VT)

### Community 3 - "Screen 3 Main Warehouse"
Cohesion: 0.60
Nodes (4): Màn Hình 3: Quản Lý Kho Chính, Sheet NhapKho (12 Cột A:L, E=ID vật tư, H=Hạn sử dụng), Sheet TongHop (11 Cột A:K, Khóa A = Mã VT, Drill-down Cột B), Sheet XuatKho (12 Cột A:L, D=ID VT, G=Khoa phòng)

### Community 4 - "System Spec & Architecture Seam"
Cohesion: 0.50
Nodes (4): Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow), ExcelExportService (.xlsx Workbook Generator), InventoryDashboardService (Normalization, Joins, Alerts, Filtering), SheetFeedPort Testing & Ingestion Seam

## Knowledge Gaps
- **7 isolated node(s):** `grill-me Skill Definition`, `med-inventory Repository`, `Nghiệp Vụ Xuất Excel Từ Dữ Liệu Cột Danh Mục`, `Bộ Lọc, Ẩn Dòng = 0 & Xuất Excel 3 Chế Độ (Màn Hình 2)`, `SPEC: Medical Inventory & Tender Tracking (Screens 2, 3, 4)` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 12 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu` connect `Screen 4 Tender Tracking` to `System Spec & Architecture Seam`, `System Spec & Architecture Seam`?**
  _High betweenness centrality (0.245) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` (e.g. with `Màn Hình 2: Quản Lý Kho Lẻ` and `Màn Hình 3: Quản Lý Kho Chính`) actually correct?**
  _`Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `grill-me Skill Definition`, `med-inventory Repository`, `Nghiệp Vụ Xuất Excel Từ Dữ Liệu Cột Danh Mục` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` connect `System Spec & Architecture Seam` to `Screen 4 Tender Tracking`, `Screen 2 Retail Warehouse`, `Screen 3 Main Warehouse`?**
  _High betweenness centrality (0.240) - this node is a cross-community bridge._
- **Why does `Màn Hình 2: Quản Lý Kho Lẻ` connect `Screen 2 Retail Warehouse` to `System Spec & Architecture Seam`, `System Spec & Architecture Seam`?**
  _High betweenness centrality (0.179) - this node is a cross-community bridge._