# 03: Bảng Kho Chính hiện cột "Loại vật tư", lọc & xuất Excel

**What to build:** Trên bảng **Kho Chính**, quản lý kho thấy **cột "Loại vật tư"** ngay sau cột **ĐVT** (dạng nhãn viền, mã không có trong danh mục thì hiện `-`), **lọc** được bảng theo loại vật tư, **tìm kiếm** được theo tên loại, và **file Excel** xuất ra có kèm cột này đúng vị trí. Bộ lọc loại vật tư phải dùng được **cùng lúc** với bộ lọc Cảnh báo date và Trạng thái Tồn kho sẵn có.

**Blocked by:** 02 — API Kho Chính trả về "Loại vật tư" cho từng Mã VT

**Status:** resolved

- [x] Cột **"Loại vật tư"** hiển thị trên bảng Kho Chính **ngay sau cột `ĐVT`** — cùng vị trí tương đối với bảng Kho Lẻ (khối thông tin mô tả vật tư nằm trước khối số liệu tồn kho).
- [x] Giá trị hiển thị dạng **nhãn viền** giống cột cùng loại ở bảng Kho Lẻ; mã không có trong danh mục hiển thị `-` (chữ thường, không phải nhãn).
- [x] Bộ lọc **"Lọc theo Loại vật tư"**: `Tất cả` + danh sách loại có thực tế trong dữ liệu đang lọc; đặt cạnh các bộ lọc hiện có.
- [x] Bộ lọc loại vật tư **kết hợp (AND)** được với bộ lọc Cảnh báo date và Trạng thái Tồn kho; nút **Đặt lại** xoá được cả bộ lọc mới.
- [x] **Tìm kiếm nhanh** khớp theo tên loại vật tư (không phân biệt hoa/thường và không dấu).
- [x] File **Excel xuất bảng chính** có cột "Loại vật tư" **ngay sau `ĐVT`**, đúng giá trị đang hiển thị, tôn trọng bộ lọc đang áp dụng; giữ nguyên quy tắc `Mã VT` / `Số Lô` ở dạng text.
- [x] **Drill-down lịch sử nhập kho / xuất kho** không đổi.
- [x] Test tầng màn hình (render trang thật, chặn mạng): cột đúng **vị trí** sau `ĐVT` với giá trị đúng; mã không khớp hiện `-`; **lọc** theo loại vật tư lọc đúng tập dòng; **lọc kết hợp** với bộ lọc khác vẫn đúng; **tìm kiếm** theo loại ra kết quả; **file Excel** có cột "Loại vật tư" đúng vị trí và đúng giá trị.

## Comments

Triển khai trên nhánh tích hợp `feat/main-warehouse-category` (`e1d41c9`):

- Bảng (14 cột): `Mã VT │ Tên dùng chung │ Tên thương mại │ Quy cách │ ĐVT │ **Loại vật tư** │ Tồn đầu │ Nhập │ Xuất │ Tồn cuối │ Giá trị tồn cuối │ Số hợp đồng │ Cảnh báo date │ Trạng thái Tồn kho`.
- Excel (15 cột): cột `Loại vật tư` ở **index 6**, ngay sau `ĐVT` (index 5), khớp thứ tự trên màn hình.
- Có giá trị → nhãn viền; rỗng → chữ `-` mờ (không phải nhãn, không phải `Chưa phân loại` — nhãn đó thuộc Kho Lẻ).
- Option của bộ lọc derive **client-side từ `data.items`** (đã xác nhận `MainWarehouseKpis` không có mảng `categories` như bảng Kho Lẻ), loại rỗng bị loại khỏi danh sách, sắp xếp theo `localeCompare(…, 'vi')`.
- Bộ lọc mới nằm trong cùng callback `filter` của `filteredItems` nên **AND** với Cảnh báo date + Trạng thái Tồn kho; `hasFilters` và `resetFilters` đã cập nhật.
- `getMainSearchableText` đã nối thêm `category`; `InventoryDataTable` chuẩn hoá không dấu/không phân biệt hoa thường nên tìm `hoa chat` ra đúng dòng `Hóa chất`.

**Hai điểm cần người dùng chốt (đã nêu trong báo cáo implementer):**

1. Ô export khi loại vật tư rỗng ghi `-` (khớp giá trị đang hiển thị theo AC) — **khác** convention raw của `ĐVT`/`Tên thương mại` ngay cùng danh sách export. Chỉ ảnh hưởng mã không có trong danh mục.
2. Placeholder của ô tìm kiếm **chưa** nhắc "Loại vật tư" (tìm kiếm đã khớp loại vật tư, chỉ là placeholder chưa cập nhật) — implementer giữ nguyên để không phá truy vấn của test cũ; có thể nối thêm mà không hỏng regex hiện tại.

Hai điểm này được gom vào vòng `code-review` cuối để sửa gọn một lần.
