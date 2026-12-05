# Specification: `med-ui` Frontend Core (AuthGate, API Interceptor, Login & Business Screens)

**Status:** ready-for-agent  
**Target Area:** `med-ui` (Next.js 16 Static Export on Cloudflare `$0`)  
**References:** `GLOSSARY.md`, `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`, `PLAN_NGHIEP_VU.md`, `.scratch/med-api-core/spec.md`

---

## Problem Statement

With `med-api` running on Cloudflare Workers Free (`$0`, stateless, user-delegated Google OAuth), hospital staff now need a browser frontend (`med-ui`) that connects securely to `med-api` while keeping hosting at `$0` (Cloudflare Static Assets via Next.js `output: 'export'`) and maintaining full compatibility with per-spreadsheet Google Drive permissions:

1. **No Server Middleware on Static Export:** Because `med-ui` builds with `output: 'export'` and `med-api` authenticates via browser-held Google `access_token` (`Bearer` headers, zero cookies/secrets), Next.js server `middleware.ts` does not execute. Protected routes must enforce access on the client without leaking protected UI during hydration or breaking static builds.
2. **Short-Lived OAuth Tokens & Concurrent Requests:** Google Identity Services (`initTokenClient`) tokens expire every 60 minutes. When multiple dashboard requests fail with `401` simultaneously or the user refreshes the tab (`F5`), naive retry logic causes duplicate Google consent prompts, race conditions, or lost navigation context.
3. **Partial Access & Real-World Vietnamese Inventory Workflows:** Staff members may hold Viewer access to **Kho Lẻ** while lacking access to **Kho Chính** or **Gói thầu** sheets; tables must handle large client-side filtering/sorting smoothly without input lag, render Vietnamese number/date/`%` formats and multi-badge notes accurately, and export `.xlsx` files locally (keeping leading-zero codes and **Lô date** as text) without overloading `med-api`.

---

## Solution

Build the `med-ui` frontend foundation around four clean client layers:

1. **Intercepted API Client & Short-Lived Session Store:** Store the Google `access_token` in memory synchronized with `sessionStorage`, inject `Authorization: Bearer <token>` on every `med-api` request, and intercept `401` responses with a single-flight silent refresh lock (`requestAccessToken({ prompt: '' })`) before falling back to `/login`.
2. **Client Route Guard (`AuthGate`) & Google GIS Login Flow:** Keep Next.js `output: 'export'`, load Google Identity Services non-blockingly (`afterInteractive`), and replace server `middleware.ts` with a protected layout `AuthGate` backed by `GET /api/v1/auth/me` and a public `/login` screen supporting safe return redirects.
3. **Typed Service & SWR Data Layer:** Expose typed domain services (`auth`, `tenders`, `retail-warehouse`, `main-warehouse`) wrapped in `swr` hooks keyed by authenticated identity for automatic request deduplication, per-user cache isolation, and explicit `?refresh=true` cache busting.
4. **Business Screens & Client-Side `.xlsx` Export:** Deliver a status/navigation shell on `/dashboard` (deferred KPI aggregation pending updated Screen 1 spec) plus full interactive screens for **Kho Lẻ**, **Kho Chính**, and **Gói thầu** / **Phần** tracking with `@tanstack/react-table` + `useDeferredValue` filtering, on-demand drill-down drawers, graceful per-sheet `PERMISSION_DENIED` cards, and dynamic-loaded `write-excel-file/browser` exports.

---

## User Stories

### Authentication, Route Guard & Session Lifecycle

1. As a hospital staff member visiting any protected route without a valid Google token, I want `AuthGate` to hold back protected content without visual flicker and redirect me to `/login` preserving my intended destination path, so that unauthorized screens are never exposed.
2. As an authenticated user reloading the browser (`F5`) within the same tab, I want my Google `access_token` restored from `sessionStorage` into memory and validated against `GET /api/v1/auth/me`, so that I stay signed in without re-clicking the Google login button.
3. As a staff member closing the browser tab, I want my `sessionStorage` token discarded automatically, so that shared hospital workstations do not retain long-lived session access.
4. As a staff member signing in on `/login`, I want to authenticate via Google Identity Services requesting `spreadsheets.readonly`, `openid`, `email`, and `profile` scopes, and see a clear error if I decline or uncheck spreadsheet permissions, so that partial OAuth consent is never saved as a broken session.
5. As an authenticated user whose Google `access_token` expires after 60 minutes while using the app, I want the API interceptor to pause concurrent `401` failures behind a single silent refresh attempt (`requestAccessToken({ prompt: '' })`) and replay failed requests transparently, so that I experience zero popup storms and only return to `/login?reason=expired` if silent refresh fails.
6. As a user clicking Sign Out in the sidebar account menu, I want my token store cleared, SWR cache purged for all keys, and navigation returned to `/login`, so that switching Google accounts never leaks cached data from the previous user.

### Per-Sheet Permission Gating & Navigation

7. As an authenticated user, I want the sidebar to display my profile (`name`, `email` from `GET /api/v1/auth/me`) and list all business screens (**Tổng quan**, **Kho Lẻ**, **Kho Chính**, **Thầu & Tiếp Liệu**) with subtle lock badges on any screen whose sheet returned `denied`, so that navigation remains predictable regardless of my role.
8. As a user lacking Viewer permission on one of the three spreadsheets, I want opening that screen to render a clear `PERMISSION_DENIED` card identifying the target spreadsheet and offering a `Kiểm tra lại quyền` action (`?refresh=true`) rather than hiding the route or logging me out.

### Screen 1 — Dashboard Tổng Quan Shell (`/dashboard`)

9. As an authenticated user landing on `/dashboard`, I want a clean overview showing my access matrix across **Kho Lẻ**, **Kho Chính**, and **Gói thầu** (sourced solely from `GET /api/v1/auth/me`) with quick links into each module and a reserved placeholder notice for upcoming aggregated KPIs, so that the home route avoids triggering three separate heavy list calls until the dedicated Screen 1 specification and backend contract are defined.

### Screen 2 — Quản Lý Kho Lẻ (`/retail-warehouse`)

10. As a retail warehouse manager, I want `/retail-warehouse` to display summary KPIs (`Tổng danh mục`, `Tổng số lượng xuất`, `Tổng giá trị sử dụng (VNĐ)`, `Tổng giá trị tồn cuối`) with Vietnamese dot-separated formatting (`1.524`) and a `Làm mới dữ liệu` button (`?refresh=true`).
11. As a retail warehouse manager, I want to filter **Kho Lẻ** rows by date range (`from`/`to` sent to `med-api`), material category (including `"Chưa phân loại"`), clinical department with usage `> 0`, a toggle to hide zero-usage items, and instant accent-insensitive client search across **ID VT**, item name, and BHYT code without typing lag (`useDeferredValue`).
12. As a retail warehouse manager, I want duplicate **ID VT** rows (such as variants sharing an **ID VT** with distinct names or units) preserved via `rowKey` and clickable to open a drill-down drawer fetching `GET /api/v1/retail-warehouse/:idVt/history` on demand.
13. As a retail warehouse manager inspecting the **Kho Lẻ** drill-down drawer, I want to filter daily transactions by department/date, see untruncated `Ghi chú` text with non-exclusive badges (**Da liễu**, **RHM**, **TMH**, **Tủ trực** for **Khoa Ngũ Quan** and emergency cabinets), and inspect the 12-department allocation breakdown with an optional `> 0` filter.
14. As a retail warehouse manager, I want client-side `.xlsx` export supporting three modes aligned to current filters: compact table export, full department matrix export (including the `TỔNG CỘNG TOÀN VIỆN` summary row), and drill-down transaction history export.

### Screen 3 — Quản Lý Kho Chính (`/main-warehouse`)

15. As a main warehouse keeper, I want `/main-warehouse` to display **Kho Chính** KPIs (total items, total closing stock value, counts of expired / `<= 3` month / `3–6` month expiry alerts, and out-of-stock / low-stock items) and a main `TongHop` table showing **Mã VT**, **Tên dùng chung**, **Tên thương mại**, specification, unit, stock balances, contract number, **Cảnh báo date** (`NONE_LONG_TERM`, `EXPIRED`, `CRITICAL_3M`, `WARNING_6M`, `OK`), and stock status.
16. As a main warehouse keeper, I want instant client search by **Mã VT**, **Tên dùng chung**, **Tên thương mại**, or contract number (`useDeferredValue`), combined with status filters (**Cảnh báo date**, `Trạng thái Tồn kho`) and sorting by nearest expiry date, closing stock, or closing value.
17. As a main warehouse keeper clicking **Tên dùng chung** on a row, I want a drill-down drawer fetching `GET /api/v1/main-warehouse/:maVt/history` (properly URL-encoding Vietnamese **Mã VT** values like `BỘ 001`) with two tabs preserving state across switches: **Lịch sử Nhập kho** (`NhapKho`, showing **Lô date** and `Hạn sử dụng`) and **Lịch sử Xuất kho** (`XuatKho`, filterable by department and date range).
18. As a main warehouse keeper, I want `.xlsx` export for the filtered `TongHop` view and per-tab `NhapKho` / `XuatKho` history in the drawer, forcing **Mã VT** and **Lô date** cells to explicit Text type so Excel never strips leading zeros or alters batch codes.

### Screen 4 — Quản Lý Thầu & Tiếp Liệu (`/tenders`)

19. As a procurement officer, I want `/tenders` to show **Gói thầu** summary metrics and contract cards across **Phần** (`NS26`, `BG26`, `BK26`, `OD26`, `VT26`, `KK26`, `HC26`) and suppliers (preserving `Mã Số Thuế` as text) alongside the detailed **Mã** item progress table.
20. As a procurement officer, I want to filter **Mã** items by **Phần**, supplier, **Cảnh báo hết thầu** status, and instant search (`useDeferredValue`), with unlinked alert fields rendering cleanly as `UNLINKED` until an external alert sheet is integrated.
21. As a procurement officer, I want client-side `.xlsx` export respecting active filters in two modes (full tracking table and slim catalog mode: `STT`, **Mã**, `Đơn vị tính`, `Danh mục và đơn vị cung cấp`), formatting **Mã** and `Đơn vị tính` as Text, quantities as `#,##0`, percentages as `0.0%`, bold headers, and auto-fitted column widths.

---

## Implementation Decisions

- **Static Export & Client Route Guard (No `middleware.ts`):**
  - Keep Next.js `output: 'export'` enabled to host `med-ui` on Cloudflare Static Assets at `$0` (avoiding OpenNext/Workers SSR costs above the `10 ms` Free CPU ceiling) and align with `ADR-0001` (token held in browser JS, not server cookies).
  - Structure routes into public routes (`/login`) and a protected route-group layout guarded by a client `AuthGate` component. During initial client hydration before token verification finishes, render only a neutral loading skeleton so protected markup never flashes.
  - Validate `?next=` return URLs strictly to relative app paths (must start with single `/`) to prevent open redirects after login.
- **API Interceptor & Token Lifecycle:**
  - Implement a lightweight typed `fetch`-based `apiClient` interceptor (avoiding extra HTTP library bundle overhead) that reads runtime-validated `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` configuration via `zod`.
  - Store `{ accessToken, expiresAt }` in module memory synced to `sessionStorage`, reading storage only inside client callbacks/effects (`rerender-defer-reads` / SSR safety).
  - Wrap silent token refresh (`requestAccessToken({ prompt: '' })` with a bounded timeout) behind a module-level single-flight promise lock so concurrent `401` responses trigger at most one GIS handshake and retry once before purging state and emitting an expiry event to `AuthGate`.
  - Distinguish HTTP `401` (transport/authentication failure triggering interceptor retry) from HTTP `200` with `{ status: 'PERMISSION_DENIED' }` (domain state passed through to UI).
- **SWR Service Layer (`client-swr-dedup`):**
  - Install `swr` and create a typed `services/` layer matching `med-api` controllers 1:1 (`auth`, `tenders`, `retail-warehouse`, `main-warehouse`) consumed via dedicated SWR hooks.
  - Scope SWR cache keys by the active authenticated user session identifier (or clear the global SWR cache cleanly on logout/account switch) so data never crosses accounts (`ADR-0001`).
  - Disable aggressive background focus revalidation because `med-api` already caches sheet payloads for 60–120s; wire explicit screen `Làm mới dữ liệu` actions to pass `?refresh=true` and update SWR cache.
  - Conditionally trigger drill-down history SWR fetches only when a row drawer is open, and always URL-encode `:idVt` and `:maVt` path parameters (handling spaces and Vietnamese diacritics like `BỘ 001`).
- **Performance & Rendering Rules (`vercel-react-best-practices`):**
  - Load the Google Identity Services script via `next/script` with `strategy="afterInteractive"` (`rendering-script-defer-async`).
  - Keep `write-excel-file/browser` behind a dynamic `import()` inside the shared Excel export helper (`bundle-dynamic-imports`) so export code adds zero bytes to initial page loads.
  - Use `@tanstack/react-table` with client-side filtering/sorting/pagination (`ADR-0002`), decoupling raw input state from table `globalFilter` via `useDeferredValue` (`rerender-use-deferred-value`) so keystrokes stay responsive on 1,000+ rows.
  - Avoid declaring child components inside parent components (`rerender-no-inline-components`), extract static skeletons/SVG wrappers cleanly, prefer explicit ternary rendering (`count > 0 ? ... : null`, `rendering-conditional-render`), and preserve tab state inside multi-tab drawers using `<Activity>` (`rendering-activity`).
- **Shared Domain Modules (Zero Duplication):**
  - Centralize Vietnamese formatting utilities (`1.524`, VNĐ, `DD/MM/YYYY`, `%` normalization, accent-insensitive text normalization for search), shared `PERMISSION_DENIED` empty-state card, shared DataTable toolbar/pagination wrapper, and typed `write-excel-file/browser` exporter builder.
- **Cross-Repo Configuration Note (`med-api`):**
  - Ensure `med-api` `CORS_ORIGINS` includes the local `med-ui` dev port (e.g., `http://localhost:3001` when `med-api` occupies `3000`) and the production Cloudflare Pages/Assets origin.

*(Conceptual client error & permission flow derived from our design session:)*

```text
API Request ─▶ Attach Bearer ─▶ HTTP 401 ─▶ Single-Flight GIS Refresh ─┬─ OK ─▶ Retry Request (once)
                                                                       └─ Fail ─▶ Clear Session ─▶ /login
                            └─ HTTP 200 ─┬─ status: 'OK' ─▶ Render Screen Data / SWR Cache
                                         └─ status: 'PERMISSION_DENIED' ─▶ Shared Permission Card
```

---

## Testing Decisions

- **Testing Philosophy:** Verify observable user and network-boundary behavior only. Never mock internal domain helpers (`vn-format`, table filter predicates, token-store internals) or assert private hook state; test against deterministic fixtures matching real `med-api` DTO shapes.
- **Seam 1 — API Client Interceptor, Token Store & SWR Auth Flow (Unit / Integration Seam at `globalThis.fetch` + GIS Global Boundary):**
  - Override `globalThis.fetch` and stub `window.google.accounts.oauth2` to verify end-to-end client behavior: `Bearer` header attachment, concurrent `401` responses collapsing into a single `requestAccessToken({ prompt: '' })` call and single retry, expiry fallback clearing storage + SWR cache, `PERMISSION_DENIED` passthrough on HTTP `200`, and URL encoding of Vietnamese **Mã VT** (`BỘ 001`) on history calls.
- **Seam 2 — Protected Routing (`AuthGate`), Login & Business Screens (Component/Page Integration Seam via React Testing Library + `write-excel-file/browser` Boundary):**
  - Render `/login`, `AuthGate` wrapper, and each screen page (`/dashboard`, `/retail-warehouse`, `/main-warehouse`, `/tenders`) with real `@tanstack/react-table` state and stubbed `fetch` responses (`med-api` DTO fixtures).
  - Verify unauthenticated redirect to `/login?next=...`, full OAuth scope validation on sign-in, per-screen `PERMISSION_DENIED` card & `?refresh=true` retry, deferred search + multi-filter + zero-usage toggle, duplicate **ID VT** preservation via `rowKey`, drill-down drawer rendering (**Khoa Ngũ Quan** badges, 2-tab **Kho Chính** history), and the exact cell schema (`type: String` on **Mã**/**Mã VT**/**Lô date**, numeric/percent formats, bold headers) passed into `write-excel-file/browser`.
- **Seam 3 — Static Export & Type Safety Gate:**
  - Run `eslint`, `tsc --noEmit`, and `next build` (`output: 'export'`) to verify static HTML/asset generation across all routes (`/`, `/login`, `/dashboard`, `/retail-warehouse`, `/main-warehouse`, `/tenders`) with zero SSR/hydration build errors.
- **Prior Art:** Follows the high-level public-seam philosophy used in `.scratch/med-api-core/spec.md` (`supertest` + boundary port overrides without mocking internal parsers). Because `med-ui` does not yet include Vitest/Testing Library dependencies, setting up that test runner alongside the first foundation ticket enables automated verification from Ticket 01 onward.

---

## Out of Scope

- **Screen 1 (`Dashboard Tổng Quan`) Aggregated KPIs & Charts:** Deferred until the business specification adds the Screen 1 contract and any dedicated `med-api` endpoint; `/dashboard` ships strictly as an auth-status and navigation shell.
- **Next.js Server Runtime, `middleware.ts`, or `HttpOnly` Auth Cookies:** Rejected to preserve `$0` Cloudflare Static Assets hosting and `ADR-0001`.
- **Server-Side Pagination on `med-api`:** Explicitly kept out per `ADR-0002`.
- **External `Cảnh báo hết thầu` Sheet Integration:** Screen 4 renders the backend's `UNLINKED` placeholder until that external sheet schema is provided.
- **Direct Google Sheets Mutations:** `med-ui` requests `spreadsheets.readonly` scope only.

---

## Further Notes

- **OAuth & CORS Prerequisites:** Local and production testing requires a valid `NEXT_PUBLIC_GOOGLE_CLIENT_ID` configured with authorized JavaScript origins on Google Cloud Console and matching origins in `med-api`'s `CORS_ORIGINS` environment variable.
- **Design System Alignment:** UI screens should follow the typography, spacing, and visual hierarchy rules documented in `med-ui/DESIGN.md` alongside the installed `@shadcn/dashboard-01` primitives.
- **Workflow Next Step:** Once testing seams are confirmed, break this spec into dependency-ordered vertical-slice tickets using `/to-tickets`.
