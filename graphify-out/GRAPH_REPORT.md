# Graph Report - med-inventory  (2026-12-04)

## Corpus Check
- 141 files · ~48,806 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .jsonc 1)

## Summary
- 768 nodes · 985 edges · 121 communities (47 shown, 74 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `780dd75a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Màn Hình 2: Quản Lý Kho Lẻ
- interface
- devDependencies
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
- auth.service.ts
- .oxlintrc.json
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
- tsconfig.build.json
- nest-cli.json
- Codebase Design
- During the session
- Hướng Dẫn Sử Dụng Bộ Skills Trong Dự Án `med-inventory`
- Test-Driven Development
- Process
- package.json
- to-spec/SKILL.md
- Process
- auth.module.ts
- interface
- interface
- interface
- interface
- interface
- Domain Docs
- Issue tracker: Local Markdown
- unplugin-swc
- interface
- interface
- interface
- interface
- interface
- implement-spec/SKILL.md
- @nestjs/cli@^12.0.0
- @nestjs/testing
- auth.controller.ts
- app.e2e-spec.ts
- source-map-support@^0.5.21
- supertest
- @swc/core@^1.16.22
- AppModule
- @types/node@^24.0.0
- Specification: `med-api` Core Backend (Auth, Google Sheets Ingestion, Screens 2, 3, 4)
- wrangler@^4.170.0
- GoogleAuthGuard
- GoogleSheetsFeedAdapter
- Language
- Stateless Edge Cache, Pure Domain Services, and Client-Side Excel Export
- @nestjs/mau@^0.2.6
- ts-node@^10.9.2
- @types/express@^5.0.0

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 28 edges
2. `compilerOptions` - 20 edges
3. `scripts` - 17 edges
4. `TenderQueryDto` - 17 edges
5. `GoogleSheetsFeedAdapter` - 14 edges
6. `SheetFeedPort` - 14 edges
7. `AppModule` - 11 edges
8. `Quick Reference` - 11 edges
9. `Sections` - 11 edges
10. `@nestjs/config` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Further Notes` --references--> `createNestHttpServer()`  [INFERRED]
  .scratch/med-api-core/spec.md → med-api/src/worker.ts
- `01: Google OAuth Guard, Auth /me Endpoint & Per-User SheetFeedPort Foundation` --references--> `AppModule`  [INFERRED]
  .scratch/med-api-core/issues/01-auth-and-sheets-foundation.md → med-api/src/app.module.ts
- `03: Screen 2 (Retail Warehouse) List, ID VT Cost Join & Column M Drill-Down` --references--> `AppModule`  [INFERRED]
  .scratch/med-api-core/issues/03-retail-warehouse-module.md → med-api/src/app.module.ts
- `04: Screen 3 (Main Warehouse) TongHop Table, Expiry Alerts & Dual-Tab Drill-Down` --references--> `AppModule`  [INFERRED]
  .scratch/med-api-core/issues/04-main-warehouse-module.md → med-api/src/app.module.ts
- `01: Google OAuth Guard, Auth /me Endpoint & Per-User SheetFeedPort Foundation` --references--> `GoogleAuthGuard`  [INFERRED]
  .scratch/med-api-core/issues/01-auth-and-sheets-foundation.md → med-api/src/auth/google-auth.guard.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Screen 3 Main Warehouse Pipeline** — plan_nghiep_vu_sheet_tonghop, plan_nghiep_vu_sheet_nhapkho, plan_nghiep_vu_sheet_xuatkho, plan_nghiep_vu_canh_bao_date_nhapkho_h [EXTRACTED 1.00]
- **Spec Ingestion-to-Export Architecture** — spec_sheetfeedport_seam, spec_inventory_dashboard_service, spec_excel_export_service, spec_domain_contracts [EXTRACTED 1.00]

## Communities (121 total, 74 thin omitted)

### Community 0 - "Màn Hình 2: Quản Lý Kho Lẻ"
Cohesion: 0.11
Nodes (21): Sheet Ban nhap thong tin VTTH (6 Cột Gốc), Bộ Lọc Tìm Kiếm, Phần Trăm Động & NCC, Bộ Lọc, Ẩn Dòng = 0 & Xuất Excel 3 Chế Độ (Màn Hình 2), Cột 7: Cảnh báo hết thầu (Lookup theo Mã), Drill-down Lịch Sử Xuất/Hoàn & Highlight Cột P (Da liễu, RHM, TMH, Tủ trực), Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard), Màn Hình 2: Quản Lý Kho Lẻ, Màn Hình 3: Quản Lý Kho Chính (+13 more)

### Community 1 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 2 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261201.1, oxlint-tsgolint@^7.0.2001, prettier@^3.4.2, ts-loader@^9.5.2, tsconfig-paths@^4.2.0, @types/supertest@^7.0.0, typescript@^6.0.2 (+7 more)

### Community 3 - "app.module.ts"
Cohesion: 0.05
Nodes (22): Agent skills, Domain docs, Issue tracker, NestJS, Production data: NestJS Observe, Workflow, @nestjs/throttler@^6.8.0, rxjs@^7.8.1 (+14 more)

### Community 4 - "TenderQueryDto"
Cohesion: 0.09
Nodes (11): TenderModuleStatusDto, PercentOperator, EQ, GT, GTE, LT, LTE, TenderQueryDto (+3 more)

### Community 5 - "@nestjs/common"
Cohesion: 0.09
Nodes (15): helmet@^8.3.0, configureApp(), IS_PUBLIC_KEY, Public(), DomainException, HealthController, ShutdownService, bootstrap() (+7 more)

### Community 8 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, incremental, isolatedModules (+12 more)

### Community 9 - "2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu"
Cohesion: 0.08
Nodes (23): 1. Tổng Quan 4 Màn Hình Chính, 2.1. Nguồn Dữ Liệu Đầu Vào, 2.2. Dữ Liệu Tham Chiếu Hiện Có Từ `Thông tin gói thầu`, 2.3. Cấu Trúc Bảng Hiển Thị Chính (7 Cột), 2.4. Bộ Lọc, Tìm Kiếm & Giao Diện Bố Cục Đề Xuất, 2.5. Nghiệp Vụ Xuất File Excel Từ Dữ Liệu Cột Danh Mục, 2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu, 3.1. Nguồn Dữ Liệu Đầu Vào (+15 more)

### Community 10 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, cache-manager@^7.2.9, class-transformer@^0.5.1, class-validator@^0.15.1, @nestjs/cache-manager@^12.0.5, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1, @nestjs/core@^12.0.1 (+8 more)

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
Cohesion: 0.25
Nodes (4): fetch(), getOrCreateHandler(), workerContextStorage, 01: Google OAuth Guard, Auth /me Endpoint & Per-User SheetFeedPort Foundation

### Community 16 - "auth.service.ts"
Cohesion: 0.11
Nodes (14): ScreenPermission, sha256Hex(), TokenSessionService, AppConfig, appConfig, SpreadsheetConfig, envValidationSchema, NestSheetCacheAdapter (+6 more)

### Community 17 - ".oxlintrc.json"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 60 - "tsconfig.build.json"
Cohesion: 0.29
Nodes (6): compilerOptions, rootDir, exclude, extends, include, ./tsconfig.json

### Community 61 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 77 - "Codebase Design"
Cohesion: 0.09
Nodes (21): 1. In-process, 2. Local-substitutable, 3. Remote but owned (Ports & Adapters), 4. True external (Mock), Deepening, Dependency categories, Seam discipline, Testing strategy: replace, don't layer (+13 more)

### Community 78 - "During the session"
Cohesion: 0.09
Nodes (20): ADR Format, Numbering, Optional sections, Template, What qualifies, When a decision changes, When to offer an ADR, GLOSSARY.md Format (+12 more)

### Community 79 - "Hướng Dẫn Sử Dụng Bộ Skills Trong Dự Án `med-inventory`"
Cohesion: 0.14
Nodes (13): 1. Tổng Quan Kiến Trúc Tài Liệu & Cấu Hình, 2. Luồng Làm Việc Chuẩn (4 Bước Thủ Công), 3. Bảng Tra Cứu Toàn Bộ Skills Đã Cài, 4. Hướng Dẫn Áp Dụng Ngay Cho Dự Án Hiện Tại, 5. Khi Push Lên Remote & Pull Về Máy Khác, Bước 1: Chốt kiến trúc & nghiệp vụ — `/grill-with-docs` *(hoặc `/grill-me`)*, Bước 2: Đóng gói thành Spec — `/to-spec`, Bước 3: Bóc tách thành các Ticket cắt dọc — `/to-tickets` (+5 more)

### Community 80 - "Test-Driven Development"
Cohesion: 0.15
Nodes (10): Designing for Mockability, When to Mock, Anti-patterns, Rules of the loop, Seams: where tests go, Test-Driven Development, What a good test is, Bad Tests (+2 more)

### Community 81 - "Process"
Cohesion: 0.15
Nodes (12): 1. Gather context, 2. Explore the codebase (optional), 3. Draft vertical slices, 4. Quiz the user, 5. Publish the tickets to the configured tracker, Acceptance criteria, Blocked by, <NN>: <Ticket title> (+4 more)

### Community 82 - "package.json"
Cohesion: 0.18
Nodes (10): author, description, @nestjs/schematics@^12.0.0, oxlint@^1.58.0, license, name, private, version (+2 more)

### Community 83 - "to-spec/SKILL.md"
Cohesion: 0.22
Nodes (8): Further Notes, Implementation Decisions, Out of Scope, Problem Statement, Process, Solution, Testing Decisions, User Stories

### Community 84 - "Process"
Cohesion: 0.25
Nodes (7): 1. Pin the fixed point, 2. Identify the spec source, 3. Identify the standards sources, 4. Spawn both sub-agents in parallel, 5. Aggregate, Process, Why two axes

### Community 85 - "auth.module.ts"
Cohesion: 0.18
Nodes (6): AuthenticatedUser, GoogleTokenVerifierAdapter, GoogleUserInfoPayload, GOOGLE_TOKEN_VERIFIER, GoogleTokenVerifierPort, VerifiedGoogleUser

### Community 86 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 87 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 88 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 89 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 90 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 91 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 92 - "Issue tracker: Local Markdown"
Cohesion: 0.33
Nodes (5): Conventions, Issue tracker: Local Markdown, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 93 - "unplugin-swc"
Cohesion: 0.40
Nodes (4): unplugin-swc@^2.0.0, vitest@^5.1.2, unplugin-swc, vitest

### Community 94 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 95 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 96 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 97 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 98 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 102 - "auth.controller.ts"
Cohesion: 0.17
Nodes (6): AuthController, AuthMeQuery, authMeQuerySchema, AuthMeResponse, AuthService, AuthenticatedRequest

### Community 103 - "app.e2e-spec.ts"
Cohesion: 0.23
Nodes (8): Consequences, Considered Options, User-Delegated Google OAuth and Per-Sheet Permission Gating, BatchGetResponse, SHEET_FEED_PORT, SheetAccessResult, SheetFeedPort, SheetFetchResult

### Community 107 - "AppModule"
Cohesion: 0.17
Nodes (6): AppModule, TendersModule, 02: Screen 4 (Tenders) Endpoints & Vietnamese Parsing Foundation, 03: Screen 2 (Retail Warehouse) List, ID VT Cost Join & Column M Drill-Down, 04: Screen 3 (Main Warehouse) TongHop Table, Expiry Alerts & Dual-Tab Drill-Down, Testing Decisions

### Community 109 - "Specification: `med-api` Core Backend (Auth, Google Sheets Ingestion, Screens 2, 3, 4)"
Cohesion: 0.17
Nodes (11): Authentication & Per-Sheet Access Gating, Data Ingestion, Normalization & Caching, Further Notes, Out of Scope, Problem Statement, Screen 2 — Quản Lý Kho Lẻ (`retail-warehouse`), Screen 3 — Quản Lý Kho Chính (`main-warehouse`), Screen 4 — Quản Lý Thầu & Tiếp Liệu (`tenders`) (+3 more)

### Community 114 - "GoogleAuthGuard"
Cohesion: 0.25
Nodes (4): AuthModule, GoogleAuthGuard, SheetsModule, Implementation Decisions

### Community 116 - "Language"
Cohesion: 0.33
Nodes (5): Language, Medical Inventory & Tender Tracking, Nhóm Kho Chính (Screen 3), Nhóm Kho Lẻ (Screen 2), Nhóm Thầu & Tiếp Liệu (Screen 4)

### Community 117 - "Stateless Edge Cache, Pure Domain Services, and Client-Side Excel Export"
Cohesion: 0.50
Nodes (3): Consequences, Considered Options, Stateless Edge Cache, Pure Domain Services, and Client-Side Excel Export

## Knowledge Gaps
- **12 isolated node(s):** `EQ`, `GT`, `GTE`, `LT`, `LTE` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 444 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **74 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `app.module.ts`, `TenderQueryDto`, `auth.controller.ts`, `app.e2e-spec.ts`, `dependencies`, `auth.service.ts`, `package.json`, `auth.module.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `EQ`, `GT`, `GTE` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Màn Hình 2: Quản Lý Kho Lẻ` be split into smaller, more focused modules?**
  _Cohesion score 0.11462450592885376 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `app.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.054426705370101594 - nodes in this community are weakly interconnected._
- **Should `TenderQueryDto` be split into smaller, more focused modules?**
  _Cohesion score 0.08888888888888889 - nodes in this community are weakly interconnected._