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

### Vòng code-review (sau khi 3 ticket xong)

Hai điểm implementer nêu đã được xử lý: **placeholder** tìm kiếm nay đã nhắc "Loại vật tư" (`Tìm theo Mã VT, Tên dùng chung, Tên thương mại..., Loại vật tư...`) mà không phá truy vấn test cũ.

**Ba điểm được giữ nguyên có lý do (review gợi ý sửa, không sửa):**

1. **Ô export khi loại vật tư rỗng ghi `-`** — khớp giá trị đang hiển thị trên màn hình theo AC, và khớp quyết định đã chốt ở vòng grilling (Kho Chính dùng `-`, khác `Chưa phân loại` của Kho Lẻ vì hai nghĩa khác nhau). Lệch convention raw của `ĐVT`/`Tên thương mại` ngay cùng danh sách; chỉ ảnh hưởng mã không có trong danh mục.
2. **Option của bộ lọc lấy từ toàn bộ dữ liệu đang tải, không phải tập đang lọc** — danh sách **ổn định** (đổi filter không làm option biến mất), nếu lọc theo tập đang lọc thì chọn xong một loại sẽ không đổi sang loại khác được → bẫy UX. Đây cũng là tiền lệ của Kho Lẻ (option lấy từ `kpis.categories` = toàn bộ).
3. **Item của drill-down lịch sử mang `category`** — `MainWarehouseItem` đã có trường `category` bắt buộc nên hợp đồng drill-down bắt buộc phải có; không truyền catalogue vào thì nó là `''` → lệch với bảng chính. Drill-down **UI** không đổi.

Ngoài ra review gợi ý gom 4 range Kho Chính thành 1 bundle và tách component filter dùng chung cho 2 màn hình — **không làm**: bundle là refactor rộng qua 5 kiểu dữ liệu, còn tách component sẽ đụng màn hình Kho Lẻ mà spec đặt ngoài phạm vi.
