# Specification: Dynamic Sheet Config (`sheet-settings` via Cloudflare KV + Nest Cache + shadcn `/settings`)

**Status:** ready-for-agent  
**Target Area:** `med-api` (Workers KV + NestJS Cache + Config Service) & `med-ui` (`/settings` page with shadcn UI)  
**References:** `med-api/worker.mjs`, `med-api/wrangler.jsonc`, `med-api/src/sheets/nest-sheet-cache.adapter.ts`, `med-ui/lib/nav/screens.ts`, `med-ui/DESIGN.md`, `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`

---

## Problem Statement

Hiện tại `med-api` đọc ID của 3 file Google Sheet từ biến môi trường tĩnh ([app.config.ts](file:///C:/Users/Admin/.paseo/worktrees/15imcb3y/bold-wolverine/med-api/src/config/app.config.ts)), hardcode 7 vùng dữ liệu `A1` trực tiếp trong `TendersService`, `RetailWarehouseService` và `MainWarehouseService`, và lấy ngày hiện tại làm mốc đối chiếu hạn dùng Kho Chính. Khi chuyển sang kỳ/file Google Sheet mới hoặc đổi dòng bắt đầu/kết thúc (`từ ô đến ô`), người vận hành phải sửa env và redeploy Worker.

---

## Locked Design Decisions

1. **Lưu trữ & Cache:** Cloudflare Workers KV (`MED_CONFIG_KV`, binding qua `workerContextStorage` trong [worker.mjs](file:///C:/Users/Admin/.paseo/worktrees/15imcb3y/bold-wolverine/med-api/worker.mjs#L8)) kết hợp `@nestjs/cache-manager` (`NestSheetCacheAdapter`). Chạy local Node/Vitest ngoài Wrangler tự động fallback sạch về in-memory / env mặc định.
2. **Phạm vi chỉnh sửa (Giữ gọn):** Chỉ cho phép chỉnh **3 Link/ID Google Sheet**, **7 vùng `từ ô đến ô`**, và **1 mốc Ngày tổng hợp (`summaryDate`: `YYYY-MM-DD`)**; toàn bộ ngưỡng nghiệp vụ còn lại (`Tồn thấp = 10`, `Cận date 90/180 ngày`, `Cache 90s`, `12 Khoa/Phòng mặc định`, `4 nhãn Khoa Ngũ Quan`) hiển thị **chỉ đọc** để nhân viên đối chiếu.
3. **Hiển thị & Quyền hạn:** `GET /api/v1/settings/sheets` **trả về đầy đủ Link/ID đang áp dụng** để hiển thị lên UI; **mọi user đã đăng nhập Google** (`GoogleAuthGuard`) đều có quyền gọi `GET`, `PUT` và `DELETE` khôi phục mặc định.
4. **Cột đầu dải ô:** Cho phép đổi tên tab và dòng bắt đầu/kết thúc (vd `A3:Z500`), yêu cầu cột bắt đầu giữ nguyên `A` để tái sử dụng nguyên parser hiện tại.

---

## Architecture & Backend Plan (`med-api`)

1. **KV Binding & Config Store Port (`med-api/src/settings/`):**
   - Khai báo `kv_namespaces` (`binding: "MED_CONFIG_KV"`) trong [wrangler.jsonc](file:///C:/Users/Admin/.paseo/worktrees/15imcb3y/bold-wolverine/med-api/wrangler.jsonc).
   - Tạo `SheetConfigPort` + `KvSheetConfigAdapter` (đọc/ghi JSON tại key `settings:sheets:v1`, cache trong `CACHE_MANAGER` tại key `config:sheets:v1` theo `cacheTtlMs`).
   - Hỗ trợ trích xuất `spreadsheetId` từ nguyên URL Google Sheets (`https://docs.google.com/spreadsheets/d/<ID>/...`) hoặc ID trần, đồng thời lưu/trả cả `link` chuẩn `https://docs.google.com/spreadsheets/d/<ID>/edit` và `id`.
   - Validate 7 vùng `từ ô đến ô` (tab không rỗng, dải `A<row>:<col>[<row>]`).
   - Validate `summaryDate` (`YYYY-MM-DD` hợp lệ, mặc định là ngày hiện tại theo UTC+7 nếu chưa set).
2. **Endpoints (`/api/v1/settings/sheets`, protected by `GoogleAuthGuard`):**
   - `GET /api/v1/settings/sheets`: Trả cấu hình hợp nhất (`kv` hoặc `env-default`), gồm:
     - `source`: `'kv' | 'env-default'` & `updatedAt`
     - `summaryDate`: `'YYYY-MM-DD'`
     - `sheets`: `{ retailWarehouse: { spreadsheetId, url, summaryRange, historyRange }, mainWarehouse: { spreadsheetId, url, summaryRange, inboundRange, outboundRange }, tenders: { spreadsheetId, url, contractsRange, itemsRange } }`
     - `constants`: `{ lowStockThreshold: 10, criticalExpiryDays: 90, warningExpiryDays: 180, cacheTtlMs, defaultDepartments: [...], noteBadges: ['Da liễu', 'RHM', 'TMH', 'Tủ trực'] }`
   - `PUT /api/v1/settings/sheets`: Validate Zod, ghi KV, xóa key cache `config:sheets:v1`, trả payload mới nhất.
   - `DELETE /api/v1/settings/sheets`: Xóa key override khỏi KV và xóa cache config để quay về mặc định `env`.
3. **Nối vào 4 Service hiện tại:**
   - `AuthService`, `TendersService`, `RetailWarehouseService`, `MainWarehouseService` đọc từ `SheetConfigService` thay vì `appConfig.spreadsheets` và hằng range tĩnh.
   - Gắn `spreadsheetId` + `ranges` + `summaryDate` (với `MainWarehouseService`) vào `cacheKey` (bao gồm `auth:permissions:${tendersId}:${retailId}:${mainId}`) để đổi cấu hình là dữ liệu/quyền cập nhật tức thì.
   - `buildMainWarehouseDataset` dùng `summaryDate` làm `evaluationDate` đối chiếu hạn dùng (`daysUntilExpiry`).

---

## Frontend Plan with shadcn (`/settings` in `med-ui`)

Dùng các component shadcn đã cài sẵn trong `med-ui/components/ui/` (`Card`, `Input`, `Label`, `Button`, `Badge`, `Tabs`, `Separator`, `Skeleton`, `sonner` toast) và giữ `output: 'export'`:

1. **Navigation & Service Layer:**
   - Thêm mục **Cấu hình Sheet** (`/settings`, icon `SettingsIcon` từ `lucide-react`) vào sidebar (`APP_SCREENS` hoặc nhóm cấu hình riêng trong [app-sidebar.tsx](file:///C:/Users/Admin/.paseo/worktrees/15imcb3y/bold-wolverine/med-ui/components/app-sidebar.tsx), không cần `permissionKey` vì mọi user đã đăng nhập đều vào được).
   - Tạo `med-ui/services/settings.service.ts` (`getSheetSettings`, `updateSheetSettings`, `resetSheetSettings`) và hook `med-ui/hooks/use-sheet-settings.ts` (SWR).
2. **Giao diện `/settings` (`med-ui/app/(protected)/settings/page.tsx`):**
   - **Header bar:** Tiêu đề *Cấu hình Nguồn Dữ Liệu Google Sheets*, `Badge` hiển thị nguồn (`Đang dùng cấu hình KV` / `Mặc định hệ thống`) + thời gian cập nhật, cùng 2 nút `Khôi phục mặc định` (`variant="outline"`) và `Lưu cấu hình` (Teal primary).
   - **Card 1 — Ngày tổng hợp & Trạng thái:**
     - `Input type="date"` cho `Ngày tổng hợp` (`YYYY-MM-DD`, `tabular-nums`) kèm mô tả ngắn (`max-w-[65ch]`) giải thích ngày này dùng làm mốc đối chiếu hạn dùng Kho Chính.
   - **Card 2 — Nguồn Sheet & Vùng dữ liệu (`Tabs` 3 tab: `Kho Lẻ`, `Kho Chính`, `Thầu & Tiếp Liệu`):**
     - Mỗi tab có:
       - `Input` dán **Link Google Sheet hoặc ID** (hiển thị sẵn URL hiện tại khi load).
       - Các hàng **Tên tab** + **Từ ô** + **Đến ô** (ghép/tách sạch từ A1 range như `XNT_KHOLE!A1:Z` → Tab `XNT_KHOLE`, Từ `A1`, Đến `Z`, kèm inline validation báo ngay nếu cột đầu không phải `A` hoặc ô sai định dạng).
   - **Card 3 — Quy tắc & Ngưỡng tham khảo (Chỉ đọc):**
     - Trình bày gọn bằng grid `Badge` + `font-mono tabular-nums` lấy từ `data.constants` (`Tồn thấp <= 10`, `Cận date đỏ <= 90 ngày`, `Sắp hết hạn <= 180 ngày`, `Cache 90s`, `12 Khoa/Phòng mặc định`, `4 nhãn Ngũ Quan`).
   - **Đồng bộ cache sau khi Lưu / Reset:**
     - Gọi `toast.success(...)`, chạy `mutate(() => true, undefined, { revalidate: false })` để làm sạch cache cũ của 3 màn kho/thầu, và gọi `refreshPermissions()` (`/auth/me?refresh=true`) để sidebar cập nhật ngay trạng thái quyền của bộ link mới.

---

## Acceptance Criteria

1. `med-api` lưu/đọc cấu hình thành công qua `MED_CONFIG_KV` (và fallback sạch khi chạy Node dev/test), kết hợp `CACHE_MANAGER` và key cache theo từng bộ `spreadsheetId` + `range` + `summaryDate`.
2. `GET / PUT / DELETE /api/v1/settings/sheets` hoạt động cho mọi user đã xác thực (`GoogleAuthGuard`), chuẩn hóa URL Google Sheet sang `spreadsheetId`, validate range bắt đầu bằng cột `A` và `YYYY-MM-DD`.
3. `MainWarehouseService` tính `daysUntilExpiry` theo `summaryDate` đang cấu hình.
4. `med-ui/app/(protected)/settings/page.tsx` dựng hoàn chỉnh bằng shadcn (`Card`, `Tabs`, `Input`, `Label`, `Badge`, `Button`), giữ `output: 'export'`, và pass RTL + `fetch` stub tests.
5. Pass toàn bộ `med-api` (`npm test`, `npm run test:e2e`, `npm run build`) và `med-ui` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`).
