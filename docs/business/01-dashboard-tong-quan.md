# Màn Hình 1: Dashboard Tổng Quan Toàn Bệnh Viện (`/dashboard`)

> **Tài liệu kỹ thuật liên quan:** [`.scratch/dashboard-monthly-dept-chart/spec.md`](../../.scratch/dashboard-monthly-dept-chart/spec.md) · [`.scratch/dashboard-overview/spec.md`](../../.scratch/dashboard-overview/spec.md) · **Thuật ngữ:** [`GLOSSARY.md`](../../GLOSSARY.md)

---

## 1. Mục Tiêu Nghiệp Vụ

Cung cấp góc nhìn tập trung, tự động tải ngay khi mở màn hình `/dashboard` về **diễn biến tiêu thụ theo từng tháng của từng Khoa/Phòng từ nguồn xuất Kho Chính (`XuatKho`)** (hiển thị đồng thời cả **Số tiền `VNĐ`** lẫn **Số danh mục `Mã VT` duy nhất**) và **xu hướng giá trị sử dụng toàn viện theo ngày**, kèm chú thích minh bạch nguồn dữ liệu và quy tắc loại trừ luân chuyển nội bộ.

---

## 2. Nguồn Dữ Liệu Đầu Vào

1. **Sheet `XuatKho`** *(thuộc spreadsheet **Kho Chính** — mặc định dải `A1:L`)*:
   - Nguồn dữ liệu duy nhất cho biểu đồ đường **Tiêu thụ từng Khoa/Phòng theo từng tháng** (`monthlyDepartmentUsage`), đọc các cột `Ngày sử dụng`, `ID VT` (`Mã VT`), `Khoa phòng`, `Giá trị sử dụng`.
   - Cũng đóng góp phần xuất sử dụng trực tiếp của Kho Chính vào biểu đồ **Xu hướng giá trị sử dụng toàn viện theo ngày**.
2. **Sheet `nhap_su_dung kho le`** *(thuộc spreadsheet **Kho Lẻ** — mặc định dải `A1:O`)*:
   - Kết hợp với `XuatKho` để tổng hợp **Xu hướng giá trị sử dụng toàn viện theo ngày** (`dailyTrend`), hỗ trợ lọc khoảng ngày `Từ ngày – Đến ngày`.
3. **Sheet `BAO_CAO_TOAN_VIEN`** *(tạm ẩn / ngừng đọc trên `/dashboard`)*:
   - API `/dashboard` ngừng gọi đọc `BAO_CAO_TOAN_VIEN` để giảm chi phí truy vấn Google Sheets; mã nguồn parser và các biểu đồ/thẻ tổng hợp liên quan được giữ ở trạng thái comment/tạm ẩn để có thể khôi phục khi cần.

---

## 3. Quy Tắc Làm Sạch, Tính Toán & Hợp Nhất

1. **Loại trừ Luân chuyển nội bộ Kho Lẻ & Chuẩn hóa tên Khoa/Phòng:**
   - Mọi dòng xuất trên `XuatKho` có `Khoa phòng` bắt đầu bằng `Kho lẻ` (VD: **Kho lẻ tây y**, **Kho lẻ nội trú** — không phân biệt dấu/hoa thường) bị loại trừ khỏi thống kê tiêu thụ Khoa/Phòng và xu hướng toàn viện để tránh tính trùng với `nhap_su_dung kho le`.
   - Các tên Khoa/Phòng viết tắt trên `XuatKho` (`Sản`, `Nhi`, `Lão khoa`, `Châm cứu`, `Ngũ Quan`, `Gây mê hồi sức`, `Hồi sức chống độc`, `Phục hồi chức năng`, `Phòng khám A`...) được chuẩn hóa về tên đầy đủ thống nhất (`Khoa Sản`, `Khoa Nhi`...).
2. **Tổng hợp tiêu thụ Khoa/Phòng theo tháng từ `XuatKho` (`monthlyDepartmentUsage`):**
   - Lọc theo khoảng `Từ ngày – Đến ngày` (nếu có); bỏ qua dòng thiếu `Ngày sử dụng` hợp lệ.
   - Nhóm theo khóa `(Khoa, tháng YYYY-MM)`:
     - **Số tiền (`usageValueVnd`):** `SUM(Giá trị sử dụng)` làm tròn VNĐ.
     - **Số danh mục (`catalogCount`):** đếm số **`Mã VT` duy nhất** (chuẩn hóa `trim` + viết hoa) phát sinh trong tháng tại khoa đó.
   - Trả về danh sách tháng tăng dần (`YYYY-MM`), danh sách Khoa/Phòng giảm dần theo tổng giá trị tiêu thụ toàn kỳ (`totalUsageValueVnd`, kèm `totalCatalogCount` duy nhất toàn kỳ), điền `0` cho các tháng không phát sinh để đường biểu đồ nối liên tục.
3. **Xu hướng giá trị sử dụng toàn viện theo ngày (`dailyTrend`):**
   - Tổng hợp theo ngày từ `XuatKho` (đã loại trừ `Kho lẻ*`) cộng `nhap_su_dung kho le`, sắp xếp tăng dần theo ngày.

---

## 4. Hành Vi Tải, KPI & Thứ Tự 2 Biểu Đồ Hiển Thị

1. **Tự động tải khi mở trang & suy giảm an toàn:**
   - Khi người dùng đã xác thực vào `/dashboard` (với khoảng ngày hợp lệ), hệ thống tự động gọi `/dashboard` ngay (dùng cache theo phiên người dùng trên server và SWR), không cần bấm nút tải thủ công; giữ nút **`Làm mới`** (`?refresh=true`) để ép đọc lại dữ liệu mới nhất từ Google Sheets.
   - Nếu tài khoản chỉ có quyền xem 1 trong 2 file (chỉ Kho Chính hoặc chỉ Kho Lẻ), màn hình suy giảm an toàn: hiển thị dữ liệu nguồn hợp lệ (`OK`) và báo rõ trạng thái nguồn còn lại (`PERMISSION_DENIED` / `NOT_CONFIGURED`).
2. **KPI đầu trang & khối tạm ẩn:**
   - Giữ nguyên 4 thẻ KPI phân hệ đầu trang (`Tồn kho chính`, `Tiêu thụ Kho Lẻ`, `Tổng giá trị Gói thầu`, `Gói thầu Hóa chất XN`), bộ lọc `Từ ngày – Đến ngày`, nút `Làm mới` / `Kiểm tra lại quyền` và 4 thẻ truy cập nhanh phân hệ cuối trang.
   - Tạm ẩn (comment) 4 thẻ tóm tắt `BAO_CAO_TOAN_VIEN`, 5 biểu đồ cũ (`Top 10 sử dụng vs Tồn cuối`, `Top 5 Kho Lẻ & Tồn cuối`, `Cơ cấu 4 nhóm vận động`, `Cột ngang so sánh chi phí Khoa/Phòng`, `Kho Chính vs Kho Lẻ`, `Nhóm hàng`) và biểu đồ cột `So sánh quy mô giá trị các phân hệ (VNĐ)`.
3. **Thứ tự 2 biểu đồ đang hiển thị:**
   1. **Biểu đồ 1 (trên cùng, toàn chiều ngang) — `Tiêu thụ từng Khoa/Phòng theo từng tháng (Kho Chính — XuatKho)` (`LineChart`):**
      - Có hộp ghi chú `Alert` nêu rõ số liệu chỉ lấy từ `XuatKho` (Kho Chính), đã loại trừ `Kho lẻ tây y`, `Kho lẻ nội trú` và chuẩn hóa tên Khoa/Phòng.
      - Góc phải có nút icon `(i)` kèm `Tooltip` hiển thị chính xác tên Sheet nguồn (`XuatKho`), các cột đọc (`Ngày sử dụng`, `Khoa phòng`, `ID VT` / `Mã VT`, `Giá trị sử dụng`) và công thức tính (`distinct Mã VT` + `SUM Giá trị sử dụng`).
      - Mặc định chọn **Top 5 khoa** có tổng tiền xuất cao nhất kèm thanh chip bật/tắt từng khoa và nút chọn nhanh `Top 5` / `Tất cả` / `Bỏ chọn` (tự đồng bộ về Top 5 khi bộ lọc ngày thay đổi dữ liệu).
      - Tooltip khi rê chuột hiển thị cả **Số tiền (`VNĐ`)** và **Số danh mục (`N danh mục`)** theo từng khoa; khi chọn `≤ 2` khoa sẽ hiện nhãn số trực tiếp trên điểm; bên dưới là bảng ma trận gọn `(Khoa × Tháng)` trình bày trực tiếp cả hai chỉ số cho từng điểm mà không cần hover.
   2. **Biểu đồ 2 (bên dưới) — `Xu hướng giá trị sử dụng toàn viện theo ngày` (`AreaChart`):**
      - Theo dõi biến động tổng giá trị sử dụng mỗi ngày từ `XuatKho` (loại trừ `Kho lẻ*`) + `nhap_su_dung kho le`, kèm nút icon `(i)` `Tooltip` giải thích nguồn và công thức.
