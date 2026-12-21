# Màn Hình 1: Dashboard Tổng Quan Toàn Bệnh Viện (`/dashboard`)

> **Tài liệu kỹ thuật liên quan:** [`.scratch/dashboard-overview/spec.md`](../../.scratch/dashboard-overview/spec.md) · **Thuật ngữ:** [`GLOSSARY.md`](../../GLOSSARY.md)

---

## 1. Mục Tiêu Nghiệp Vụ

Cung cấp cái nhìn tổng hợp về **thực trạng xuất – nhập – tồn và tiêu thụ vật tư, hóa chất toàn bệnh viện** trên màn hình `/dashboard` với các biểu đồ so sánh có **số liệu VNĐ / `%` cụ thể**, không phụ thuộc việc người dùng phải mở sẵn các màn hình con trước đó.

---

## 2. Nguồn Dữ Liệu Đầu Vào

1. **Sheet `BAO_CAO_TOAN_VIEN`** *(thuộc spreadsheet **Kho Lẻ** — mặc định dải `A1:AA`)*:
   - Cung cấp bức tranh xuất–nhập–tồn kỳ báo cáo toàn viện theo từng `ID VT` và `Loại vật tư`, tách phần **Kho Chính** và **Kho Lẻ**.
   - Các dòng đầu chứa thông tin kỳ báo cáo (`Từ ngày:` / `Đến ngày:`) và bảng tổng cộng đầu (`TỔNG CỘNG TOÀN VIỆN` nằm trước dòng header `ID VT`).
2. **Sheet `nhap_su_dung kho le`** *(thuộc spreadsheet **Kho Lẻ**)* và **Sheet `XuatKho`** *(thuộc spreadsheet **Kho Chính**)*:
   - Cung cấp dữ liệu chi tiết theo từng **Khoa/Phòng** và **Ngày sử dụng**, hỗ trợ bộ lọc khoảng ngày `Từ ngày – Đến ngày`.

---

## 3. Quy Tắc Làm Sạch, Tính Toán & Hợp Nhất

1. **Làm sạch `BAO_CAO_TOAN_VIEN`:**
   - Dò dòng kỳ báo cáo (`Từ ngày:` / `Đến ngày:`) và dòng header có cột đầu `ID VT`.
   - Loại bỏ dòng tổng hợp ở đầu bảng (`TỔNG CỘNG TOÀN VIỆN` trước header), dòng tổng kết cuối bảng (`TỔNG CỘNG TOÀN BỆNH VIỆN` hoặc mọi dòng có cột đầu bắt đầu bằng `TỔNG CỘNG`, không phân biệt dấu) và các dòng trống toàn khoảng trắng.
   - Parse số Việt Nam: hỗ trợ dấu chấm `.` ngăn cách hàng nghìn, dấu phẩy `,` thập phân (VD: `1.761.389.708,6`), khoảng trắng bao quanh và ô gạch ngang (`  -   ` → `0`).
   - Khi hiển thị lên giao diện luôn định dạng tiền VNĐ ngăn cách hàng nghìn bằng dấu chấm `.`.
2. **Kiểm tra lệch cân đối (`balanceAnomalyCount`):**
   - Đối chiếu `Đầu + Nhập − Chuyển − Xuất KP` với `Tồn cuối` trên từng mã ở cả Kho Chính và Kho Lẻ (ngưỡng sai lệch `> 0,01`) để phát hiện mã xuất vượt tồn sổ sách hoặc bị kẹp tồn về `0`.
3. **Phân loại 4 nhóm vận động danh mục:**
   - **Đang luân chuyển có tồn (`ACTIVE_WITH_STOCK`):** `totalUsageVnd > 0` và `closeTotalVnd > 0`.
   - **Đang dùng nhưng đã hết tồn (`ACTIVE_ZERO_STOCK`):** `totalUsageVnd > 0` (hoặc có đầu kỳ/nhập nhưng về `0`) và `closeTotalVnd <= 0`.
   - **Tồn đóng băng (`DORMANT_WITH_STOCK`):** `totalUsageVnd === 0` và `closeTotalVnd > 0`.
   - **Không phát sinh (`INACTIVE_ZERO_ALL`):** đầu kỳ, nhập, xuất và cuối kỳ đều bằng `0`.
4. **Gộp Khoa/Phòng & Xu hướng theo ngày (`XuatKho` + `nhap_su_dung kho le`):**
   - **Loại trừ luân chuyển nội bộ:** Các dòng `XuatKho` có `Khoa phòng` bắt đầu bằng `Kho lẻ` (VD: `Kho lẻ tây y`, `Kho lẻ nội trú`) bị loại khỏi thống kê tiêu thụ toàn viện để tránh cộng trùng với `nhap_su_dung kho le`.
   - **Chuẩn hóa tên Khoa/Phòng:** Map các tên rút gọn bên `XuatKho` (`Sản`, `Nhi`, `Lão khoa`, `Châm cứu`, `Ngũ Quan`, `Gây mê hồi sức`, `Hồi sức chống độc`, `Phục hồi chức năng`, `Phòng khám A`...) về tên chuẩn khớp với `Kho Lẻ` (`Khoa Sản`, `Khoa Nhi`...) để gộp chung trên một thanh so sánh.
   - Xu hướng theo ngày sắp xếp tăng dần theo thời gian.

---

## 4. Cấu Trúc KPI & Thứ Tự 6 Biểu Đồ Hiển Thị

1. **Hành vi tải & quyền truy cập:**
   - Khi mới vào `/dashboard`, hệ thống chỉ kiểm tra quyền qua `/auth/me` (không tự động gọi đồng loạt Google Sheets); người dùng bấm **`Tải biểu đồ toàn viện`** (hoặc **`Làm mới biểu đồ`**) để tải và cache theo từng phiên người dùng.
   - Nếu người dùng chỉ có quyền xem 1 trong 2 file (chỉ Kho Lẻ hoặc chỉ Kho Chính), màn hình suy giảm an toàn: vẫn hiển thị phần nguồn hợp lệ (`OK`) và báo rõ trạng thái nguồn còn lại (`PERMISSION_DENIED` / `NOT_CONFIGURED`).
2. **KPI đầu trang:**
   - Giữ 4 thẻ KPI tổng hợp (`Tồn kho chính`, `Tiêu thụ Kho Lẻ`, `Tổng giá trị Gói thầu`, `Gói thầu Hóa chất XN`), tự fallback `Tồn kho chính` và `Tiêu thụ Kho Lẻ` sang số liệu `BAO_CAO_TOAN_VIEN` nếu chưa mở từng tab riêng.
   - Hiển thị kỳ báo cáo đọc từ `BAO_CAO_TOAN_VIEN` và 4 thẻ tóm tắt toàn viện (`Tồn đầu kỳ`, `Nhập mới từ Công ty`, `Tổng sử dụng toàn viện`, `Tồn cuối kỳ`, tách phần Kho Chính và Kho Lẻ).
3. **Thứ tự 6 biểu đồ (ưu tiên cảnh báo hành động phía trên, tổng hợp Kho & Nhóm hàng xuống dưới cùng):**
   1. **Top 10 vật tư / hóa chất sử dụng cao nhất toàn viện vs Tồn cuối:** Kèm số tiền VNĐ, tỷ trọng `%`, nhãn đỏ **`Tồn: 0 đ`** cho mã đã cạn tồn và huy hiệu số mã lệch cân đối.
   2. **Top 5 tiêu thụ Kho Lẻ lớn nhất & Top 5 tồn kho cuối kỳ lớn nhất toàn viện:** Kèm giá trị VNĐ và tỷ trọng `%`, đối chiếu giá trị sử dụng trong kỳ của top tồn cuối để nhận diện hàng tồn vốn lớn ít luân chuyển.
   3. **Cơ cấu trạng thái vận động danh mục (4 phân khúc):** Hiện số mã, `%` số mã, giá trị sử dụng và giá trị tồn cuối cho từng nhóm.
   4. **So sánh chi phí sử dụng theo Khoa/Phòng (Kho Chính + Kho Lẻ dạng cột chồng) & Xu hướng giá trị sử dụng theo ngày:** Có bộ lọc `Từ ngày – Đến ngày`.
   5. **So sánh Kho Chính vs Kho Lẻ:** Đối chiếu 4 giai đoạn (`Tồn đầu kỳ`, `Nhập / Chuyển`, `Xuất sử dụng KP`, `Tồn cuối kỳ`), tách riêng luân chuyển nội bộ `Kho Chính → Kho Lẻ`.
   6. **So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng:** Phân tích theo 3 nhóm (`Hóa chất`, `Vật tư`, `Vật tư y dụng cụ khác`).
