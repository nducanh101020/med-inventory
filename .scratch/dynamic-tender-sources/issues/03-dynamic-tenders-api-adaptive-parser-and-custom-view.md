# 03: API `/tenders/sources/:sourceId`, parser thích ứng & màn chi tiết `/tenders/custom`

**What to build:** Khi người dùng mở một nguồn Thầu mở rộng từ `/tenders/list` hoặc mục ghim trên Sidebar, hệ thống điều hướng tới route tĩnh `/tenders/custom?source=<id>` (tương thích Static Export), gọi `GET /api/v1/tenders/sources/:sourceId` sử dụng parser thích ứng theo mẫu `VTTH` / `HCXN` (tự dò dòng header chứa cột `Mã` ở các dòng đầu 1–5 và tự nhận diện `Tên thương mại`), hiển thị đầy đủ KPI, biểu đồ, bộ lọc `%`, checklist đề xuất gọi hàng và xuất Excel.

**Blocked by:** 02: Quản trị `Nguồn Thầu mở rộng` trong `/settings`, quyền `/auth/me` & màn xem tập trung `/tenders/list`

**Status:** resolved

- [x] Backend cung cấp endpoint `GET /api/v1/tenders/sources/:sourceId` (hỗ trợ `?refresh=true`), trả `404 Not Found` khi `sourceId` không có trong `tenderSources`, kiểm tra ACL theo user (`PERMISSION_DENIED` / `UNAUTHENTICATED`), và cache theo từng user với khóa chứa cả `sourceId` lẫn `formatPreset`.
- [x] Tầng parser dùng chung cho nguồn động chọn nhánh theo `formatPreset` (`vtth` | `hcxn`), tự dò dòng tiêu đề chứa cột `Mã` trong 5 dòng đầu của bảng danh mục chi tiết (không cứng dòng 1 hoặc dòng 2) và tự trích xuất `Tên thương mại` khi sheet có cột tương ứng.
- [x] Frontend triển khai route `/tenders/custom` đọc tham số `?source=<id>` bên trong `<Suspense>` (tương thích Next.js static export), tái sử dụng `TendersWorkspace` với đầy đủ 3 KPI, 2 biểu đồ, danh sách hợp đồng, bộ lọc `%`, tìm kiếm, checklist chọn số lượng đề xuất và nút xuất Excel.
- [x] Màn `/tenders/custom` tự bật cột `Tên thương mại` (trên bảng, tìm kiếm và xuất Excel kèm cột trống `Lot / Date` khi xuất danh sách đề xuất) nếu nguồn dùng mẫu `hcxn` hoặc dữ liệu trả về có `tradeName`.
- [x] Màn `/tenders/custom` hiển thị trạng thái lỗi rõ ràng và nút quay về `/tenders/list` khi thiếu query `source`, `source` không tồn tại hoặc tài khoản chưa được cấp quyền truy cập file Google Sheet đó; đồng bộ active state tương ứng trên Sidebar.
- [x] Unit/component tests ở backend (API + parser thích ứng dòng 1–5 và `Tên thương mại`) và frontend (`/tenders/custom?source=<id>`) pass cùng lint/typecheck/build của cả `med-api` và `med-ui`.

## Comments

- Đã hoàn tất tại commit `5461994` và hoàn thiện hậu code-review tại `80ffe70` (`@Param('sourceId', { schema: tenderSourceIdSchema })`, `TendersController` unit tests, bảng cấu hình `CUSTOM_ITEM_COLUMN_SPECS` thay cho chuỗi ternary trong `custom-tenders.parser.ts`).
