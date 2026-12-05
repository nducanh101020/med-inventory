# 01: SheetConfigService trên Cloudflare KV + Nest Cache & API `/settings/sheets`

**What to build:** Cho phép mọi user đã đăng nhập Google xem (`GET`), cập nhật (`PUT`) hoặc khôi phục mặc định (`DELETE`) cấu hình 3 Link/ID Google Sheet, 7 vùng `từ ô đến ô` (tên tab + cột đầu `A`), và `summaryDate` (`YYYY-MM-DD`) qua `med-api`. Cấu hình lưu bền vững trên Cloudflare Workers KV (`MED_CONFIG_KV`) kết hợp `@nestjs/cache-manager`, tự làm mới cache khi thay đổi, và cấp nguồn cấu hình động cho `AuthService`, `TendersService`, `RetailWarehouseService` và `MainWarehouseService` (bao gồm dùng `summaryDate` làm mốc đối chiếu hạn dùng Kho Chính).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Khai báo KV namespace binding `MED_CONFIG_KV` trong `med-api/wrangler.jsonc` và triển khai `SheetConfigPort` + `KvSheetConfigAdapter` đọc/ghi JSON qua `workerContextStorage` (`worker.mjs`), có fallback in-memory sạch khi chạy Node dev/test ngoài Wrangler.
- [ ] Xây dựng `SheetConfigService` kết hợp `CACHE_MANAGER` (cache config tại `config:sheets:v1` theo `cacheTtlMs`, tự xóa cache khi `PUT`/`DELETE`), trích xuất `spreadsheetId` từ URL Google Sheets hoặc ID trần, trả kèm `url`, `source` (`kv` | `env-default`), `updatedAt`, `summaryDate` (mặc định ngày VN hiện tại nếu chưa set) và `constants` tham khảo chỉ đọc (`lowStockThreshold: 10`, `criticalExpiryDays: 90`, `warningExpiryDays: 180`, `cacheTtlMs`, `defaultDepartments`, `noteBadges`).
- [ ] Mở controller `/api/v1/settings/sheets` (`GET`, `PUT`, `DELETE`) bảo vệ bằng `GoogleAuthGuard` cho mọi user đã đăng nhập; validate bằng Zod (`summaryDate` `YYYY-MM-DD`, 7 vùng range bắt đầu bằng cột `A` hợp lệ).
- [ ] Nối `SheetConfigService` vào `AuthService`, `TendersService`, `RetailWarehouseService`, và `MainWarehouseService`; gắn `spreadsheetId`, `ranges` và `summaryDate` vào cache keys (bao gồm `auth:permissions:...`) và truyền `summaryDate` vào `evaluationDate` của `buildMainWarehouseDataset`.
- [ ] Bổ sung unit tests (`KvSheetConfigAdapter`, `SheetConfigService`, parse URL/range) và e2e tests (`GET/PUT/DELETE /api/v1/settings/sheets` với mock KV binding + kiểm tra `MainWarehouseService` cập nhật ngay sau khi `PUT`), pass `npm test`, `npm run test:e2e`, và `npm run build` trong `med-api/`.
