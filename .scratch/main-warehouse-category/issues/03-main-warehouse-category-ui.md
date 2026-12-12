# 03: Bảng Kho Chính hiện cột "Loại vật tư", lọc & xuất Excel

**What to build:** Trên bảng **Kho Chính**, quản lý kho thấy **cột "Loại vật tư"** ngay sau cột **ĐVT** (dạng nhãn viền, mã không có trong danh mục thì hiện `-`), **lọc** được bảng theo loại vật tư, **tìm kiếm** được theo tên loại, và **file Excel** xuất ra có kèm cột này đúng vị trí. Bộ lọc loại vật tư phải dùng được **cùng lúc** với bộ lọc Cảnh báo date và Trạng thái Tồn kho sẵn có.

**Blocked by:** 02 — API Kho Chính trả về "Loại vật tư" cho từng Mã VT

**Status:** ready-for-agent

- [ ] Cột **"Loại vật tư"** hiển thị trên bảng Kho Chính **ngay sau cột `ĐVT`** — cùng vị trí tương đối với bảng Kho Lẻ (khối thông tin mô tả vật tư nằm trước khối số liệu tồn kho).
- [ ] Giá trị hiển thị dạng **nhãn viền** giống cột cùng loại ở bảng Kho Lẻ; mã không có trong danh mục hiển thị `-` (chữ thường, không phải nhãn).
- [ ] Bộ lọc **"Lọc theo Loại vật tư"**: `Tất cả` + danh sách loại có thực tế trong dữ liệu đang lọc; đặt cạnh các bộ lọc hiện có.
- [ ] Bộ lọc loại vật tư **kết hợp (AND)** được với bộ lọc Cảnh báo date và Trạng thái Tồn kho; nút **Đặt lại** xoá được cả bộ lọc mới.
- [ ] **Tìm kiếm nhanh** khớp theo tên loại vật tư (không phân biệt hoa/thường và không dấu).
- [ ] File **Excel xuất bảng chính** có cột "Loại vật tư" **ngay sau `ĐVT`**, đúng giá trị đang hiển thị, tôn trọng bộ lọc đang áp dụng; giữ nguyên quy tắc `Mã VT` / `Số Lô` ở dạng text.
- [ ] **Drill-down lịch sử nhập kho / xuất kho** không đổi.
- [ ] Test tầng màn hình (render trang thật, chặn mạng): cột đúng **vị trí** sau `ĐVT` với giá trị đúng; mã không khớp hiện `-`; **lọc** theo loại vật tư lọc đúng tập dòng; **lọc kết hợp** với bộ lọc khác vẫn đúng; **tìm kiếm** theo loại ra kết quả; **file Excel** có cột "Loại vật tư" đúng vị trí và đúng giá trị.
