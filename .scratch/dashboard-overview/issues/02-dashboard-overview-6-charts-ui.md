# 02: Bộ 6 biểu đồ so sánh toàn viện & bộ lọc ngày trên màn hình /dashboard

**What to build:** Kết nối endpoint `GET /api/v1/dashboard` lên màn hình `/dashboard` với nút tải/làm mới chủ động (không tự gọi sheet khi mới mount `/dashboard`), bộ lọc `Từ ngày – Đến ngày`, 4 thẻ tóm tắt dòng tiền toàn viện và **6 biểu đồ so sánh có số liệu cụ thể** sắp đúng thứ tự ưu tiên (đưa 2 biểu đồ Kho Chính vs Kho Lẻ và Nhóm hàng xuống dưới cùng).

**Blocked by:** 01 — API tổng hợp Dashboard Tổng Quan (/dashboard)

**Status:** resolved

- [x] Giữ nguyên hành vi mount ban đầu của `/dashboard` (chỉ gọi `/auth/me`, giữ nguyên nút `Kiểm tra lại quyền` và các tiêu đề KPI hiện có), không làm vỡ `auth-gate.spec.tsx`.
- [x] Bổ sung nút `Tải biểu đồ toàn viện` / `Làm mới biểu đồ` cùng bộ lọc `Từ ngày – Đến ngày` (cảnh báo khi khoảng ngày ngược) và hook `useDashboardOverview` an toàn khi render ngoài `AuthProvider` trong test.
- [x] Hiển thị 6 biểu đồ so sánh bằng `ChartContainer` (Recharts) + danh sách số liệu VNĐ (dấu chấm `.`) và `%` đọc trực tiếp không phụ thuộc hover, theo đúng thứ tự DOM:
  1. Top 10 vật tư / hóa chất sử dụng cao nhất toàn viện vs Tồn cuối (kèm badge đỏ `Tồn: 0 đ` và cảnh báo mã lệch cân đối).
  2. Top 5 tiêu thụ Kho Lẻ lớn nhất & Top 5 tồn kho cuối kỳ lớn nhất toàn viện.
  3. Cơ cấu trạng thái vận động danh mục (4 nhóm).
  4. So sánh chi phí sử dụng theo Khoa/Phòng (`Kho Chính` + `Kho Lẻ`) & Xu hướng giá trị sử dụng theo ngày.
  5. *(Dưới cùng 1)* So sánh Kho Chính vs Kho Lẻ (`Tồn đầu kỳ`, `Nhập / Chuyển`, `Xuất sử dụng KP`, `Tồn cuối kỳ`, tách riêng luân chuyển nội bộ `KC → KL`).
  6. *(Dưới cùng 2)* So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng (`Hóa chất`, `Vật tư`, `Vật tư y dụng cụ khác`).
- [x] Đọc được trạng thái suy giảm khi 1 nguồn sheet bị từ chối quyền hoặc chưa tải; hiển thị fallback KPI `Tồn kho chính` và `Tiêu thụ Kho Lẻ` từ `BAO_CAO_TOAN_VIEN` khi người dùng chưa mở tab chi tiết.
- [x] Unit/component tests trên `/dashboard` kiểm chứng cả bài test KPI cũ lẫn 6 biểu đồ + thứ tự đặt 2 biểu đồ xuống dưới cùng; `tsc --noEmit`, `eslint` trên các file thay đổi, và `next build` đều pass.

## Comments

Đã triển khai và kiểm chứng trong `med-ui`:
- Thêm `useOptionalAuth()` trong `auth-context.tsx`, `dashboardService` (`services/dashboard.service.ts`), `useDashboardOverview` (`hooks/use-dashboard-overview.ts`), `DashboardOverviewCharts` (`components/dashboard/dashboard-overview-charts.tsx`), và tích hợp vào `app/(protected)/dashboard/page.tsx`.
- Kết quả chạy sau chỉnh sửa cuối: `vitest run` (`17` file, `54` tests pass, gồm `dashboard/page.spec.tsx`), `npm run typecheck` (`0` errors), `npx eslint` trên 7 file tạo/sửa (`0` errors), `npm run build` (`next build`) pass.
