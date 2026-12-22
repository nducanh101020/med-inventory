# 01: Tự động tải `/dashboard` khi mở trang, comment các biểu đồ cũ & bỏ đọc `BAO_CAO_TOAN_VIEN`

**What to build:** Chuyển màn hình `/dashboard` sang tự động tải và cache dữ liệu biểu đồ ngay khi mở trang, ngừng đọc sheet `BAO_CAO_TOAN_VIEN` ở backend, ẩn/comment toàn bộ 5 biểu đồ cũ, biểu đồ cột `So sánh quy mô giá trị các phân hệ` và 4 thẻ tóm tắt `BAO_CAO_TOAN_VIEN`, chỉ giữ lại biểu đồ `Xu hướng giá trị sử dụng toàn viện theo ngày` kèm icon `(i)` shadcn `Tooltip` hiển thị rõ nguồn dữ liệu khi hover.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Backend `dashboard` ngừng gửi yêu cầu đọc range `hospitalReportRange` (`BAO_CAO_TOAN_VIEN`) tới Google Sheets khi gọi `/dashboard`, chỉ đọc `XuatKho` (Kho Chính) và `nhap_su_dung kho le` (Kho Lẻ); giữ nguyên tương thích ngược cấu hình `hospitalReportRange` trong `settings`.
- [ ] Frontend `/dashboard` tự động tải `/dashboard` ngay khi người dùng đã xác thực và khoảng ngày lọc hợp lệ (`refresh: false`, cache theo phiên trên server và SWR), bỏ nút thủ công `"Tải biểu đồ toàn viện"` lúc chưa có dữ liệu và giữ nút `Làm mới` (`?refresh=true`).
- [ ] Comment lại đoạn render 4 thẻ tóm tắt `BAO_CAO_TOAN_VIEN`, 5 biểu đồ cũ trong cụm báo cáo toàn viện và biểu đồ cột `So sánh quy mô giá trị các phân hệ (VNĐ)`; giữ nguyên 4 thẻ KPI phân hệ đầu trang, bộ lọc `Từ ngày – Đến ngày` và 4 thẻ phân hệ cuối trang.
- [ ] Biểu đồ `Xu hướng giá trị sử dụng toàn viện theo ngày` có nút icon `(i)` ở góc phải dùng component `Tooltip` hiển thị chi tiết sheet nguồn (`XuatKho` Kho Chính trừ `Kho lẻ*` + `nhap_su_dung kho le` Kho Lẻ), cột đọc và quy tắc tổng hợp khi hover/focus.
- [ ] Cập nhật bộ test bảo vệ điều hướng và trang `/dashboard` ở cả backend (`dashboard` service) và frontend (`AuthGate` + `/dashboard`) xác minh hành vi auto-load, bỏ đọc `BAO_CAO_TOAN_VIEN`, Tooltip nguồn dữ liệu và không render các chart đã comment.

## Comments
