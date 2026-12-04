# Graph Report - bold-wolverine  (2026-12-04)

## Corpus Check
- 85 files · ~31,293 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .jsonc 1)

## Summary
- 446 nodes · 544 edges · 61 communities (16 shown, 45 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `820af462`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Màn Hình 2: Quản Lý Kho Lẻ
- interface
- package.json
- app.module.ts
- TenderQueryDto
- @nestjs/common
- grill-me Skill Definition
- README.md
- compilerOptions
- 2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu
- dependencies
- Quick Reference
- scripts
- Technical & Functional Specification — Medical Inventory & Tender Tracking System (Screens 2, 3, 4)
- Sections
- worker.mjs
- .oxlintrc.json
- nest-cli.json
- Implement Health Checks for Microservices
- api-use-dto-serialization.md
- api-use-interceptors.md
- api-use-pipes.md
- api-versioning.md
- arch-avoid-circular-deps.md
- arch-feature-modules.md
- arch-module-sharing.md
- arch-single-responsibility.md
- arch-use-events.md
- arch-use-repository-pattern.md
- db-avoid-n-plus-one.md
- db-use-migrations.md
- db-use-transactions.md
- devops-graceful-shutdown.md
- devops-use-config-module.md
- devops-use-logging.md
- di-avoid-service-locator.md
- di-interface-segregation.md
- di-liskov-substitution.md
- di-prefer-constructor-injection.md
- di-scope-awareness.md
- di-use-interfaces-tokens.md
- error-handle-async-errors.md
- error-throw-http-exceptions.md
- error-use-exception-filters.md
- micro-use-patterns.md
- micro-use-queues.md
- perf-async-hooks.md
- perf-lazy-loading.md
- perf-optimize-database.md
- perf-use-caching.md
- security-auth-jwt.md
- security-rate-limiting.md
- security-sanitize-output.md
- security-use-guards.md
- security-validate-all-input.md
- _template.md
- test-e2e-supertest.md
- test-mock-external-services.md
- test-use-testing-module.md

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 20 edges
2. `@nestjs/common` - 18 edges
3. `scripts` - 17 edges
4. `TenderQueryDto` - 17 edges
5. `Quick Reference` - 11 edges
6. `Sections` - 11 edges
7. `ShutdownService` - 10 edges
8. `AppService` - 8 edges
9. `Technical & Functional Specification — Medical Inventory & Tender Tracking System (Screens 2, 3, 4)` - 8 edges
10. `AppController` - 7 edges

## Surprising Connections (you probably didn't know these)
- `NestJS` --references--> `AppController`  [INFERRED]
  AGENTS.md → src/app.controller.ts
- `NestJS` --references--> `AppService`  [INFERRED]
  AGENTS.md → src/app.service.ts
- `bootstrap()` --calls--> `configureApp()`  [EXTRACTED]
  src/main.ts → src/app.bootstrap.ts
- `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` --conceptually_related_to--> `Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu`  [INFERRED]
  SPEC.md → PLAN_NGHIEP_VU.md
- `Domain Contracts (TenderItemRow, RetailStockRow, MainStockRow)` --conceptually_related_to--> `Màn Hình 2: Quản Lý Kho Lẻ`  [INFERRED]
  SPEC.md → PLAN_NGHIEP_VU.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Screen 3 Main Warehouse Pipeline** — plan_nghiep_vu_sheet_tonghop, plan_nghiep_vu_sheet_nhapkho, plan_nghiep_vu_sheet_xuatkho, plan_nghiep_vu_canh_bao_date_nhapkho_h [EXTRACTED 1.00]
- **Spec Ingestion-to-Export Architecture** — spec_sheetfeedport_seam, spec_inventory_dashboard_service, spec_excel_export_service, spec_domain_contracts [EXTRACTED 1.00]

## Communities (61 total, 45 thin omitted)

### Community 0 - "Màn Hình 2: Quản Lý Kho Lẻ"
Cohesion: 0.11
Nodes (21): Sheet Ban nhap thong tin VTTH (6 Cột Gốc), Bộ Lọc Tìm Kiếm, Phần Trăm Động & NCC, Bộ Lọc, Ẩn Dòng = 0 & Xuất Excel 3 Chế Độ (Màn Hình 2), Cột 7: Cảnh báo hết thầu (Lookup theo Mã), Drill-down Lịch Sử Xuất/Hoàn & Highlight Cột P (Da liễu, RHM, TMH, Tủ trực), Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard), Màn Hình 2: Quản Lý Kho Lẻ, Màn Hình 3: Quản Lý Kho Chính (+13 more)

### Community 1 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 2 - "package.json"
Cohesion: 0.06
Nodes (49): author, description, devDependencies, @cloudflare/workers-types@^5.20261201.1, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1 (+41 more)

### Community 3 - "app.module.ts"
Cohesion: 0.06
Nodes (22): NestJS, Production data: NestJS Observe, @nestjs/config@^12.1.1, rxjs@^7.8.1, zod@^4.6.7, @nestjs/config, rxjs, zod (+14 more)

### Community 4 - "TenderQueryDto"
Cohesion: 0.09
Nodes (11): class-transformer, TenderModuleStatusDto, PercentOperator, EQ, GT, GTE, LT, LTE (+3 more)

### Community 5 - "@nestjs/common"
Cohesion: 0.10
Nodes (13): helmet@^8.3.0, helmet, @nestjs/common, @nestjs/core, @nestjs/terminus, configureApp(), AppModule, DomainException (+5 more)

### Community 8 - "compilerOptions"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 9 - "2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu"
Cohesion: 0.08
Nodes (23): 1. Tổng Quan 4 Màn Hình Chính, 2.1. Nguồn Dữ Liệu Đầu Vào, 2.2. Dữ Liệu Tham Chiếu Hiện Có Từ `Thông tin gói thầu`, 2.3. Cấu Trúc Bảng Hiển Thị Chính (7 Cột), 2.4. Bộ Lọc, Tìm Kiếm & Giao Diện Bố Cục Đề Xuất, 2.5. Nghiệp Vụ Xuất File Excel Từ Dữ Liệu Cột Danh Mục, 2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu, 3.1. Nguồn Dữ Liệu Đầu Vào (+15 more)

### Community 10 - "dependencies"
Cohesion: 0.12
Nodes (15): dependencies, class-transformer@^0.5.1, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/terminus@^12.2.0, @nestjs/throttler@^6.8.0 (+7 more)

### Community 11 - "Quick Reference"
Cohesion: 0.12
Nodes (16): 10. DevOps & Deployment (LOW-MEDIUM), 1. Architecture (CRITICAL), 2. Dependency Injection (CRITICAL), 3. Error Handling (HIGH), 4. Security (HIGH), 5. Performance (HIGH), 6. Testing (MEDIUM-HIGH), 7. Database & ORM (MEDIUM-HIGH) (+8 more)

### Community 12 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, build, cf:deploy, cf:dev, cf:dry-run, deploy, format, lint (+9 more)

### Community 13 - "Technical & Functional Specification — Medical Inventory & Tender Tracking System (Screens 2, 3, 4)"
Cohesion: 0.12
Nodes (15): Architectural Seam & Module Boundaries, Core Domain Shapes (Conceptual Contracts), Cross-Sheet Join & Alert Contracts, Data Ingestion & Sanitization Rules, Further Notes, Implementation Decisions, Out of Scope, Problem Statement (+7 more)

### Community 14 - "Sections"
Cohesion: 0.17
Nodes (11): 10. DevOps & Deployment (devops), 1. Architecture (arch), 2. Dependency Injection (di), 3. Error Handling (error), 4. Security (security), 5. Performance (perf), 6. Testing (test), 7. Database & ORM (db) (+3 more)

### Community 15 - "worker.mjs"
Cohesion: 0.33
Nodes (3): fetch(), getOrCreateHandler(), workerContextStorage

### Community 16 - ".oxlintrc.json"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 17 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

## Knowledge Gaps
- **11 isolated node(s):** `GTE`, `LTE`, `GT`, `LT`, `EQ` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 258 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **45 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `app.module.ts`, `package.json`, `dependencies`, `TenderQueryDto`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **What connects `GTE`, `LTE`, `GT` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Màn Hình 2: Quản Lý Kho Lẻ` be split into smaller, more focused modules?**
  _Cohesion score 0.11462450592885376 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05580693815987934 - nodes in this community are weakly interconnected._
- **Should `app.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05803921568627451 - nodes in this community are weakly interconnected._
- **Should `TenderQueryDto` be split into smaller, more focused modules?**
  _Cohesion score 0.08558558558558559 - nodes in this community are weakly interconnected._