# Graph Report - med-ui  (2026-12-06)

## Corpus Check
- 99 files · ~33,950 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .example 1, .ico 1)

## Summary
- 640 nodes · 1863 edges · 28 communities (24 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `017282b7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sidebar.tsx
- retail-warehouse/page.tsx
- main-history-drawer.tsx
- types.ts
- settings/page.tsx
- package.json
- retail-warehouse/page.spec.tsx
- components.json
- token-store.ts
- dependencies
- compilerOptions
- auth-context.tsx
- useAuth
- gis-client.ts
- app/layout.tsx
- drawer.tsx
- api-client.ts
- auth-gate.spec.tsx
- scripts
- theme-provider.tsx
- next
- eslint.config.mjs
- tenders/page.spec.tsx
- Next.js template
- Design System: Med UI (Apple Design Token System)
- AGENTS.md
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `react` - 40 edges
2. `Button()` - 30 edges
3. `MainHistoryDrawerBody()` - 28 edges
4. `Card()` - 26 edges
5. `CardHeader()` - 26 edges
6. `CardTitle()` - 26 edges
7. `CardDescription()` - 26 edges
8. `CardContent()` - 26 edges
9. `AuthProvider()` - 26 edges
10. `formatVnNumber()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `renderPermissionBadge()` --calls--> `Badge()`  [EXTRACTED]
  app/(protected)/dashboard/page.tsx → components/ui/badge.tsx
- `ProtectedLayout()` --calls--> `AuthGate()`  [EXTRACTED]
  app/(protected)/layout.tsx → components/auth/auth-gate.tsx
- `renderProtectedShell()` --calls--> `ProtectedLayout()`  [EXTRACTED]
  components/auth/auth-gate.spec.tsx → app/(protected)/layout.tsx
- `createMainWarehouseColumns()` --calls--> `formatExpiryBadgeText()`  [EXTRACTED]
  app/(protected)/main-warehouse/main-warehouse-config.tsx → components/main-warehouse/main-history-config.ts
- `createMainWarehouseColumns()` --calls--> `Badge()`  [EXTRACTED]
  app/(protected)/main-warehouse/main-warehouse-config.tsx → components/ui/badge.tsx

## Import Cycles
- None detected.

## Communities (28 total, 4 thin omitted)

### Community 0 - "sidebar.tsx"
Cohesion: 0.06
Nodes (52): ProtectedLayout(), AppSidebar(), SCREEN_ICONS, NavMain(), NavMainItem, getInitials(), NavUser(), SiteHeader() (+44 more)

### Community 1 - "retail-warehouse/page.tsx"
Cohesion: 0.11
Nodes (60): getReasonSnapshot(), LoginPage(), noopSubscribe(), readLoginQueryParams(), DashboardPage(), OVERVIEW_CHART_CONFIG, renderPermissionBadge(), MainWarehousePage() (+52 more)

### Community 2 - "main-history-drawer.tsx"
Cohesion: 0.09
Nodes (50): FULL_TENDERS_EXCEL_COLUMNS, getTenderSearchableText(), matchesPercentFilter(), PercentOperator, SLIM_CATALOG_EXCEL_COLUMNS, TENDER_COLUMNS, formatExpiryBadgeText(), HistorySummaryToolbarProps (+42 more)

### Community 3 - "types.ts"
Cohesion: 0.05
Nodes (55): createMainWarehouseColumns(), getMainSearchableText(), MAIN_WAREHOUSE_EXCEL_COLUMNS, MainSortOption, sortMainItems(), STOCK_STATUS_META, COMPACT_RETAIL_EXCEL_COLUMNS, getRetailSearchableText() (+47 more)

### Community 4 - "settings/page.tsx"
Cohesion: 0.06
Nodes (36): formatUpdatedAt(), RangeFieldRow(), RangeRowProps, SettingsEditor(), SettingsEditorProps, buildFormStateFromResponse(), buildUpdatePayloadFromForm(), getRangeValidationError() (+28 more)

### Community 5 - "package.json"
Cohesion: 0.09
Nodes (28): devDependencies, jsdom@^31.0.1, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, tailwindcss@^4, @tailwindcss/postcss@^4, @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3 (+20 more)

### Community 6 - "retail-warehouse/page.spec.tsx"
Cohesion: 0.11
Nodes (13): replaceMock, renderRetailScreen(), retailHistoryFixture, retailOkFixture, toFileMock, writeXlsxMock, authMeFixture, defaultSettingsFixture (+5 more)

### Community 7 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 8 - "token-store.ts"
Cohesion: 0.21
Nodes (17): AuthFailureReason, AuthSession, clearAuthSession(), createSessionId(), emitSessionChange(), getAccessToken(), getAuthFailureReason(), getAuthSession() (+9 more)

### Community 9 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, @base-ui/react@^1.9.0, class-variance-authority@^0.7.1, cn@^0.5.2, react@19.3.1, react-dom@19.3.1, recharts@^3.8.0, shadcn@^4.24.1 (+11 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "auth-context.tsx"
Cohesion: 0.17
Nodes (15): mainOkFixture, renderMainScreen(), toFileMock, writeXlsxMock, AuthContext, AuthContextValue, AuthProvider(), AuthStatus (+7 more)

### Community 12 - "useAuth"
Cohesion: 0.19
Nodes (14): normalizeDateRange(), RETAIL_SWR_OPTIONS, useRetailHistory(), useRetailWarehouse(), useTenders(), useAuth(), RetailHistoryQueryOptions, RetailWarehouseQueryOptions (+6 more)

### Community 13 - "gis-client.ts"
Cohesion: 0.16
Nodes (15): buildApiUrl(), getOAuth2Namespace(), GisTokenClient, GisTokenResponse, GOOGLE_REQUIRED_SCOPES, GoogleOAuth2Namespace, GoogleTokenResult, refreshGoogleTokenSilently() (+7 more)

### Community 14 - "app/layout.tsx"
Cohesion: 0.19
Nodes (10): geistMono, geistSans, RootLayout(), LENIS_OPTIONS, LenisRouteReset(), SmoothScrollProvider(), Toaster(), TooltipProvider() (+2 more)

### Community 15 - "drawer.tsx"
Cohesion: 0.17
Nodes (7): DrawerContent(), DrawerContext, DrawerContextProps, DrawerOverlay(), DrawerPortal(), DrawerSwipeHandle(), useDrawer()

### Community 16 - "api-client.ts"
Cohesion: 0.24
Nodes (12): ApiHttpMethod, apiRequest(), ApiRequestOptions, executeFetch(), parseErrorMessage(), QueryValue, refreshOrThrowExpired(), ApiError (+4 more)

### Community 17 - "auth-gate.spec.tsx"
Cohesion: 0.31
Nodes (6): authMeFixture, renderProtectedShell(), replaceMock, swr, authService, AuthMeResponse

### Community 18 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, format, lint, start, test, test:watch (+1 more)

### Community 19 - "theme-provider.tsx"
Cohesion: 0.38
Nodes (6): isTypingTarget(), ThemeHotkey(), onKeyDown(), ThemeProvider(), next-themes@^0.4.6, next-themes

### Community 20 - "next"
Cohesion: 0.33
Nodes (3): nextConfig, next@16.4.6, next

### Community 21 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 22 - "tenders/page.spec.tsx"
Cohesion: 0.40
Nodes (4): renderTendersScreen(), tendersOkFixture, toFileMock, writeXlsxMock

### Community 23 - "Next.js template"
Cohesion: 0.50
Nodes (3): Adding components, Next.js template, Using components

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `settings/page.tsx` to `sidebar.tsx`, `retail-warehouse/page.tsx`, `main-history-drawer.tsx`, `types.ts`, `package.json`, `dependencies`, `auth-context.tsx`, `useAuth`, `app/layout.tsx`, `drawer.tsx`, `auth-gate.spec.tsx`, `theme-provider.tsx`?**
  _High betweenness centrality (0.203) - this node is a cross-community bridge._
- **Should `sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05647517039922103 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `sidebar.tsx` to `retail-warehouse/page.tsx`, `main-history-drawer.tsx`, `types.ts`, `settings/page.tsx`, `package.json`, `app/layout.tsx`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `retail-warehouse/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11035007610350075 - nodes in this community are weakly interconnected._
- **Why does `cn` connect `settings/page.tsx` to `sidebar.tsx`, `retail-warehouse/page.tsx`, `main-history-drawer.tsx`, `package.json`, `dependencies`, `drawer.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `main-history-drawer.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08738277919863598 - nodes in this community are weakly interconnected._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05179982440737489 - nodes in this community are weakly interconnected._