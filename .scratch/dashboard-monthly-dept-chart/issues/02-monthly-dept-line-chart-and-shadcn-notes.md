# 02: Biểu đồ đường tiêu thụ Khoa/Phòng theo từng tháng (`XuatKho`), shadcn `Alert` + `Tooltip` & đồng bộ tài liệu

**What to build:** Bổ sung dữ liệu tổng hợp theo tháng từ sheet `XuatKho` (Kho Chính) và hiển thị biểu đồ đường đa tuyến **`Tiêu thụ từng Khoa/Phòng theo từng tháng`** lên vị trí trên cùng của khu vực biểu đồ trên `/dashboard` (trên biểu đồ `Xu hướng toàn viện theo ngày`), mỗi điểm `(Khoa, Tháng)` thể hiện rõ cả **Số tiền (`VNĐ`)** và **Số danh mục (`Mã VT` duy nhất)**, kèm callout shadcn `Alert` và hover `Tooltip` nguồn dữ liệu.

**Blocked by:** 01: Tự động tải `/dashboard` khi mở trang, comment các biểu đồ cũ & bỏ đọc `BAO_CAO_TOAN_VIEN`

**Status:** ready-for-agent

- [ ] Backend `dashboard` bổ sung tổng hợp `monthlyDepartmentUsage` chỉ từ `XuatKho` (Kho Chính): lọc theo `from`/`to`, bỏ qua dòng thiếu ngày hợp lệ, loại trừ **Luân chuyển nội bộ Kho Lẻ** (`Kho lẻ tây y`, `Kho lẻ nội trú`), chuẩn hóa tên Khoa/Phòng rút gọn, nhóm theo `(Khoa, YYYY-MM)` tính `usageValueVnd` (`SUM Giá trị sử dụng`) và `catalogCount` (số **`Mã VT` duy nhất** sau trim/uppercase trong tháng).
- [ ] Dữ liệu `monthlyDepartmentUsage` trả về mảng tháng tăng dần (`YYYY-MM`), danh sách Khoa/Phòng giảm dần theo tổng giá trị tiêu thụ toàn kỳ (đầy đủ giá trị cho từng tháng để vẽ đường liên tục) và trạng thái nguồn Kho Chính (`OK` / `PERMISSION_DENIED` / `NOT_CONFIGURED`).
- [ ] Cài thêm component `Alert` từ shadcn registry và dùng làm ghi chú trên khu vực biểu đồ nêu rõ số liệu chỉ lấy từ `XuatKho` (Kho Chính), đã loại trừ `Kho lẻ tây y`, `Kho lẻ nội trú` và chuẩn hóa tên Khoa/Phòng.
- [ ] Biểu đồ đường (`LineChart`) **Tiêu thụ từng Khoa/Phòng theo từng tháng** nằm ở trên cùng (full-width, phía trên `Xu hướng toàn viện theo ngày`), mặc định chọn Top 5 khoa có tổng tiền xuất cao nhất kèm thanh bật/tắt từng khoa (`Top 5` / `Tất cả`) và nút icon `(i)` shadcn `Tooltip` ở góc phải nêu rõ sheet/cột/công thức tính.
- [ ] Mỗi điểm `(Khoa, Tháng)` hiển thị đầy đủ **Số tiền** và **Số danh mục (`N danh mục`)** trong Tooltip biểu đồ, trên nhãn điểm trực tiếp khi chọn tối đa 2 khoa, và trong bảng số liệu gọn `(Khoa × Tháng)` bên dưới biểu đồ; giữ suy giảm an toàn khi thiếu quyền Kho Chính.
- [ ] Cập nhật tài liệu nghiệp vụ Dashboard tổng quan đồng bộ với thiết kế mới và đảm bảo toàn bộ unit/component tests, typecheck, lint và build của cả backend lẫn frontend đều pass.

## Comments
