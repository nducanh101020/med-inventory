# 01: API tổng hợp Dashboard Tổng Quan (/dashboard) từ BAO_CAO_TOAN_VIEN, XuatKho & nhap_su_dung kho le

**What to build:** Xây dựng endpoint `GET /api/v1/dashboard` (hỗ trợ `?from=`, `?to=`, `?refresh=true`) đọc và tổng hợp số liệu toàn bệnh viện từ `BAO_CAO_TOAN_VIEN` (thuộc spreadsheet Kho Lẻ) kết hợp dữ liệu chi tiết theo Khoa/Phòng và Ngày từ `XuatKho` (Kho Chính) + `nhap_su_dung kho le` (Kho Lẻ), kèm tương thích ngược cho cấu hình sheet đã lưu trong KV.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Bổ sung range mặc định `BAO_CAO_TOAN_VIEN!A1:AA` vào cấu hình mặc định của Kho Lẻ trong `settings`, giữ trường `hospitalReportRange` là tuỳ chọn ở cả schema đọc KV lẫn schema cập nhật để không phá vỡ cấu hình hiện có của bệnh viện.
- [x] Parser `BAO_CAO_TOAN_VIEN` tách kỳ báo cáo (`Từ ngày` / `Đến ngày`), loại bỏ dòng tổng đầu/cuối bảng (`TỔNG CỘNG TOÀN VIỆN`, `TỔNG CỘNG TOÀN BỆNH VIỆN`) và dòng trống, parse đúng số Việt Nam (dấu chấm `.`, phẩy thập phân `,`, ô `  -   `), phát hiện mã lệch cân đối `Đầu + Nhập − Chuyển − Xuất KP ≠ Cuối`.
- [x] Tính đủ 5 nhóm chỉ số từ `BAO_CAO_TOAN_VIEN`: tổng hợp toàn viện Kho Chính vs Kho Lẻ, đối chiếu theo `Loại vật tư`, Top 10 tiêu thụ toàn viện (kèm tồn cuối), Top 5 tiêu thụ Kho Lẻ + Top 5 tồn cuối toàn viện, và 4 phân khúc trạng thái vận động danh mục.
- [x] Gộp chi phí theo Khoa/Phòng và Xu hướng theo Ngày từ `XuatKho` + `nhap_su_dung kho le`: loại trừ xuất nội bộ `XuatKho` sang `Kho lẻ`, chuẩn hoá tên khoa phòng rút gọn (VD `Sản` → `Khoa Sản`), hỗ trợ lọc `from`/`to`.
- [x] Service đọc song song 2 spreadsheet, cache theo từng user (`?refresh=true` bypass cache), suy giảm an toàn khi 1 trong 2 nguồn `PERMISSION_DENIED`/`NOT_CONFIGURED`, và ném `401` khi `UNAUTHENTICATED`.
- [x] Unit tests đầy đủ cho tầng parser và tầng service pass cùng `oxlint` (`0` lỗi/cảnh báo) và `nest build`.

## Comments

Đã triển khai và kiểm chứng trong `med-api`:
- Range mặc định `RETAIL_HOSPITAL_REPORT_RANGE = 'BAO_CAO_TOAN_VIEN!A1:AA'` được resolve trong `SheetConfigService` và khai báo tuỳ chọn trong `StoredSheetConfig` / `updateSheetSettingsSchema`.
- `DashboardModule` (`DashboardController`, `DashboardService`, `dashboard.parser.ts`, `dashboard.types.ts`) đăng ký vào `AppModule`, tái sử dụng `parseXuatKhoRows` và `parseRetailHistoryRows`.
- Kết quả chạy sau chỉnh sửa cuối: `vitest run` (`17` file, `77` tests pass), `npm run lint` (`0` warnings, `0` errors), `npm run build` (`nest build`) thành công.
