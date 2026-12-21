# Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu (`/tenders` & `/tenders/chemicals`)

> **Phân hệ mở rộng Hóa chất xét nghiệm (HCXN):** [`.scratch/hcxn-tenders/spec.md`](../../.scratch/hcxn-tenders/spec.md) · **Thuật ngữ:** [`GLOSSARY.md`](../../GLOSSARY.md)

---

## 1. Phần A — Vật Tư Tiêu Hao (`VTTH`, `/tenders`)

### 1.1. Nguồn Dữ Liệu Đầu Vào

Dữ liệu nhánh VTTH lấy từ Google Spreadsheet `Quan ly xuat nhap VT -2026` (kết hợp thêm 1 nguồn sheet khác cho cột cảnh báo sẽ bổ sung sau):

1. **Sheet 1: `Thông tin gói thầu`** *(đã kiểm tra cấu trúc từ file CSV mẫu)*
   - Cung cấp thông tin tổng hợp ở mức **Phần gói thầu & Hợp đồng** theo 3 nhà cung cấp và 7 phần (`NS26`, `BG26`, `BK26`, `OD26`, `VT26`, `KK26`, `HC26`).
   - Các cột chính trong sheet:
     - `STT`, `Tên gói thầu`, `Các phần trúng thầu`, `Phần`
     - `Quyết định phê duyệt Kế hoạch`, `Quyết định phê duyệt KQLCNT`, `Quyết định phê duyệt KQLCNT (BV)`, `Thương thảo hợp đồng số.. ngày...`
     - `Đơn vị cung cấp`, `Mã Số Thuế`, `Số Hợp đồng`, `Ngày ký hợp đồng`, `Ngày thanh lý hợp đồng`
     - `Giá trị các phần`, `Giá trị hàng hóa đã nghiệm thu`, `Thanh lý hợp đồng`, `Còn lại`, `Giá trị hợp đồng bằng chữ`
2. **Sheet 2: `Ban nhap thong tin VTTH`** *(nguồn chính cho bảng chi tiết)*
   - Theo xác nhận nghiệp vụ, sheet này đã có sẵn công thức trên Google Sheet để tự tổng hợp `Số lượng trúng thầu`, `% đã thực hiện`, `Còn lại thầu`.
   - Ứng dụng đọc trực tiếp dữ liệu đã tổng hợp từ các cột sau:
     1. `Mã`
     2. `Đơn vị tính`
     3. `Danh mục và đơn vị cung cấp`
     4. `Số lượng trúng thầu`
     5. `% đã thực hiện`
     6. `Còn lại thầu`
3. **Nguồn bổ sung (Sẽ mô tả sau): Nguồn dữ liệu `Cảnh báo hết thầu`**
   - Dùng để lấy số lượng đối chiếu cho cột thứ 7 **`Cảnh báo hết thầu`** (liên kết theo khóa `Mã`).

### 1.2. Dữ Liệu Tham Chiếu Hiện Có Từ `Thông tin gói thầu`

Tổng hợp nhanh từ 7 dòng dữ liệu thực tế trong sheet `Thông tin gói thầu`:

| STT | Mã Phần | Nội dung phần trúng thầu | Đơn vị cung cấp | Số Hợp đồng | Giá trị các phần (VNĐ) |
| :-: | :--- | :--- | :--- | :--- | ---: |
| 1 | `NS26` | Vật tư sử dụng nội soi can thiệp | CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG | `HD2600117324_2605221637` | 57.460.000 |
| 2 | `BG26` | Bông thấm, Băng, gạc, vật liệu cầm máu, điều trị vết thương | CÔNG TY TNHH LÊ LỢI | `HD2600117265_2605221619` | 476.334.114 |
| 3 | `BK26` | Bơm, kim tiêm, dây truyền, vật tư y tế sử dụng trong chăm sóc người bệnh | CÔNG TY TNHH LÊ LỢI | `HD2600117324_2605221637` | 2.089.681.950 |
| 4 | `OD26` | Ống thông, ống dẫn lưu, ống nối, dây nối, chạc nối, catheter | CÔNG TY TNHH LÊ LỢI | `HD2600117324_2605221637` | 118.254.000 |
| 5 | `VT26` | Găng tay và vật tư y tế sử dụng trong chẩn đoán, điều trị khác | CÔNG TY TNHH THIẾT BỊ VÀ DỤNG CỤ Y KHOA | `HD2600117151_2605221546` | 1.444.509.000 |
| 6 | `KK26` | Kim khâu, chỉ khâu, dao phẫu thuật | CÔNG TY TNHH THIẾT BỊ VÀ DỤNG CỤ Y KHOA | `HD2600117151_2605221546` | 275.634.500 |
| 7 | `HC26` | Vật tư hóa chất thông thường | CÔNG TY TNHH THIẾT BỊ VÀ DỤNG CỤ Y KHOA | `HD2600117151_2605221546` | 1.118.017.500 |

#### Quy tắc làm sạch & chuẩn hóa khi đọc `Thông tin gói thầu`
Qua kiểm tra dữ liệu thực tế trong CSV, bộ đọc dữ liệu phải xử lý các bất thường sau:
1. **Lọc dòng hợp lệ:** Bỏ qua dòng trống và các dòng tổng hợp nằm ở cuối bảng (cột 20–21: `Việt Đông`, `Y khoa`, `Lê Lợi`); chỉ nhận bản ghi có `STT` là số nguyên dương và `Phần` không rỗng.
2. **Trùng tên cột header:** Sheet có 2 cột cùng tên `Giá trị các phần` (cột 6 và cột 15). Cần ánh xạ theo **chỉ số cột (column index)** hoặc giữ 1 cột chuẩn, tránh ghi đè key khi chuyển thành JSON/object.
3. **Chuẩn hóa số tiền:** Khi xử lý dữ liệu từ Sheet/CSV (kể cả cột có dấu chấm `2.089.681.950` lẫn cột số liền `2089681950`), parse về kiểu số (`number`) để cộng/trừ tính tổng; **khi hiển thị lên bảng, thẻ KPI và báo cáo luôn định dạng ngăn cách hàng nghìn bởi dấu chấm (`.`)** theo chuẩn Việt Nam (VD: `2.089.681.950 đ`), không dùng dấu phẩy (`,`) hay để số liền.
4. **Chuẩn hóa `Mã Số Thuế`:** Giữ dạng chuỗi (`string`) và pad số `0` ở đầu đủ 10 ký tự nếu bị Google Sheet tự cắt số `0` đầu (VD: `500391288` -> `0500391288`, `106150742` -> `0106150742`).
5. **Dữ liệu nhập tay cần lưu ý:** Một số ô text có dấu hiệu kéo công thức tự tăng ngày/năm ở `Quyết định phê duyệt KQLCNT (BV)` (`2027`–`2032`) hoặc `năm 2025` ở dòng 3; không dùng các chuỗi text này để tính toán logic ngày.

### 1.3. Cấu Trúc Bảng Hiển Thị Chính (7 Cột)

Bảng dữ liệu chính trên Màn hình 4 hiển thị từng mặt hàng VTTH từ sheet `Ban nhap thong tin VTTH` kết hợp cột cảnh báo bổ sung:

| Thứ tự | Tên cột hiển thị | Nguồn dữ liệu | Kiểu dữ liệu & Định dạng | Ghi chú nghiệp vụ |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Mã** | `Ban nhap thong tin VTTH` (`Mã`) | Chuỗi (`string`), căn trái | Khóa chính để tìm kiếm, đối chiếu và nối dữ liệu `Cảnh báo hết thầu` |
| 2 | **Đơn vị tính** | `Ban nhap thong tin VTTH` (`Đơn vị tính`) | Chuỗi (`string`), căn giữa | VD: Cái, Chiếc, Hộp, Bộ, Đôi... |
| 3 | **Danh mục và đơn vị cung cấp** | `Ban nhap thong tin VTTH` (`Danh mục và đơn vị cung cấp`) | Chuỗi (`string`), căn trái | Hiển thị tên danh mục VTTH và thông tin đơn vị cung cấp; là nguồn dữ liệu chính cho chức năng **Xuất Excel danh mục** |
| 4 | **Số lượng trúng thầu** | `Ban nhap thong tin VTTH` (`Số lượng trúng thầu`) | Số (`number`), ngăn cách hàng nghìn | Tổng số lượng theo kết quả trúng thầu |
| 5 | **% đã thực hiện** | `Ban nhap thong tin VTTH` (`% đã thực hiện`) | Phần trăm (`%`), làm tròn 1–2 chữ số thập phân | Lấy trực tiếp giá trị đã tính từ sheet (hoặc chuẩn hóa `0.85` -> `85%`) kèm thanh tiến độ trực quan |
| 6 | **Còn lại thầu** | `Ban nhap thong tin VTTH` (`Còn lại thầu`) | Số (`number`), ngăn cách hàng nghìn | Số lượng thầu còn lại chưa thực hiện |
| 7 | **Cảnh báo hết thầu** | **Sheet/File khác** *(sẽ bổ sung sau)* | Số (`number`) + nhãn trạng thái | Lấy số lượng từ file/sheet khác ánh xạ theo `Mã`. Khi chưa nối nguồn ngoài, tạm hiển thị trạng thái chờ cấu hình (`-` / `Chưa liên kết`) |

#### Quy tắc làm sạch khi đọc `Ban nhap thong tin VTTH`
- Bỏ qua các dòng tiêu đề phụ, dòng trống hoàn toàn, hoặc dòng tổng cộng (nếu có) không có `Mã` hợp lệ.
- Chuẩn hóa `% đã thực hiện`: xử lý cả 2 trường hợp Google Sheet trả về dạng số thập phân (`0.75` = `75%`) hoặc chuỗi có dấu `%` (`"75%"`), tránh nhân `100` hai lần.
- Nếu `Số lượng trúng thầu`, `Còn lại thầu` rỗng hoặc lỗi công thức (`#N/A`, `#VALUE!`, `#REF!`), hiển thị cảnh báo lỗi dữ liệu thay vì làm sập cả bảng.

### 1.4. Bộ Lọc, Tìm Kiếm & Giao Diện Bố Cục

1. **Khu vực tóm tắt phía trên (từ `Thông tin gói thầu` + tổng hợp bảng VTTH):**
   - Thẻ tổng số gói/phần thầu (`7 phần`), tổng giá trị hợp đồng, tổng số mặt hàng VTTH đang theo dõi.
   - Cho phép xem nhanh thông tin hợp đồng theo từng `Đơn vị cung cấp` (`Việt Đông`, `Lê Lợi`, `Thiết bị và Dụng cụ Y khoa`) hoặc `Phần` (`NS26`..`HC26`).
2. **Thanh công cụ tìm kiếm & bộ lọc kết hợp (`AND`):**
   - **Tìm kiếm nhanh:** Ô tìm kiếm theo từ khóa (không phân biệt hoa/thường, hỗ trợ tìm không dấu), khớp trên cột `Mã` và cột `Danh mục và đơn vị cung cấp`.
   - **Mục riêng — Lọc theo điều kiện nhập `%` động (cột `% đã thực hiện`):**
     - Bố trí thành một cụm lọc riêng trên thanh công cụ gồm: chọn toán tử so sánh (`>=`, `<=`, `>`, `<`, `=`, hoặc khoảng `Từ % – Đến %`) + ô nhập số `%` tự do (VD: nhập `75`, `80`, `90`...).
     - Khi người dùng nhập giá trị (VD: `>= 80`), bảng lọc ngay các dòng thỏa điều kiện trên cột `% đã thực hiện` (dựa trên giá trị số thực tế đã chuẩn hóa về thang `0–100`).
     - Có nút `Đặt lại` / xóa nhanh điều kiện `%` để quay về toàn bộ dữ liệu.
   - **Lọc theo danh sách Đơn vị cung cấp:**
     - Dropdown / danh sách chọn theo `Đơn vị cung cấp` (lấy danh sách duy nhất từ dữ liệu `Thông tin gói thầu` — gồm `CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG`, `CÔNG TY TNHH LÊ LỢI`, `CÔNG TY TNHH THIẾT BỊ VÀ DỤNG CỤ Y KHOA` — và tự động mở rộng nếu phát sinh thêm trong `Ban nhap thong tin VTTH`).
     - Hỗ trợ chọn `Tất cả` hoặc chọn đơn vị cụ thể (hoặc chọn nhiều đơn vị), chạy kết hợp đồng thời với ô tìm kiếm và bộ lọc `%` động.
   - **Lọc bổ sung & Nút hành động:** Lọc theo trạng thái `Cảnh báo hết thầu`, nút `Làm mới dữ liệu` và **`Xuất Excel`** (xuất đúng tập dữ liệu đang khớp các bộ lọc trên).
3. **Bảng 7 cột chi tiết:**
   - Sắp xếp (Sort) được theo `Mã`, `Số lượng trúng thầu`, `% đã thực hiện`, `Còn lại thầu`, `Cảnh báo hết thầu`.
   - Hỗ trợ phân trang hoặc cuộn mượt với header cố định (sticky header).

### 1.5. Nghiệp Vụ Xuất File Excel Từ Dữ Liệu Cột Danh Mục

- **Vị trí:** Nút **`Xuất Excel`** đặt ngay trên thanh công cụ của Màn hình 4.
- **Phạm vi dữ liệu xuất:**
  - Xuất theo **dữ liệu đang được lọc/hiển thị** trên bảng (hoặc cho người dùng chọn nhanh: *Xuất danh sách đang lọc* / *Xuất toàn bộ*).
- **Nội dung file Excel đầu ra (`.xlsx`):**
  - Tên file gợi ý: `Danh_muc_theo_doi_thau_VTTH_YYYYMMDD.xlsx`.
  - Chế độ xuất cần hỗ trợ rõ theo yêu cầu **"xuất file excel từ dữ liệu cột danh mục"**:
    - **Mặc định (Đầy đủ bảng theo dõi):** Gồm cột `STT` + 7 cột trên bảng (`Mã`, `Đơn vị tính`, `Danh mục và đơn vị cung cấp`, `Số lượng trúng thầu`, `% đã thực hiện`, `Còn lại thầu`, `Cảnh báo hết thầu`) để phục vụ báo cáo/đặt hàng ngay.
    - **Tùy chọn xuất rút gọn danh mục (chỉ thông tin danh mục):** Xuất các cột định danh danh mục (`STT`, `Mã`, `Đơn vị tính`, `Danh mục và đơn vị cung cấp`) — có thể tách hoặc giữ nguyên cột `Danh mục và đơn vị cung cấp` theo đúng cấu trúc sheet gốc để dùng làm file mẫu nhập liệu/gọi hàng.
- **Quy tắc định dạng file Excel:**
  - Giữ nguyên `Mã` và `Đơn vị tính` ở dạng Text để không bị mất số `0` đầu (nếu có).
  - Định dạng cột số lượng dạng Number (`#,##0`), cột `% đã thực hiện` dạng Percentage (`0.0%`).
  - Tự động căn độ rộng cột (auto-fit column width) và in đậm dòng tiêu đề.

---

## 2. Phần B — Hóa Chất Xét Nghiệm (`HCXN`, `/tenders/chemicals`)

*(Chi tiết kỹ thuật đầy đủ xem tại [`.scratch/hcxn-tenders/spec.md`](../../.scratch/hcxn-tenders/spec.md).)*

- **Nguồn dữ liệu:** Google Spreadsheet riêng `Quan ly xuat nhap- HC - 2026`, gồm 2 sheet:
  - `Thông tin gói thầu` (mặc định `A1:T`): 8 dòng hợp đồng theo gói máy xét nghiệm (không có cột `Phần`, cột giá trị hợp đồng ở cột N; giữ cả dòng thiếu `STT` nếu có `Các phần trúng thầu` & `Đơn vị cung cấp`).
  - `Ban nhap thong tin HCXN` (mặc định `A1:U`, header ở dòng 2, dữ liệu từ dòng 6): bổ sung thêm cột **`Tên thương mại`** (cột F) cùng các cột `Đơn vị cung cấp`, `Số hợp đồng`, `Phần` (`XN26`, `CA26`, `BA26`, `SP26`, `AS26`...), `Mã`, `Danh mục`, `Đơn vị tính`, `Đơn giá`, `Số lượng trúng thầu`, `Số lượng gọi trong thầu`, `Tùy chọn mua thêm 30%`, `Số lượng đã thực hiện`, `Còn lại`, `% đã sử dụng`.
- **Hiển thị & thao tác:** Điều hướng qua sub-menu `Vật tư tiêu hao (VTTH)` và `Hóa chất xét nghiệm (HCXN)` trên Sidebar; lọc theo `Đơn vị cung cấp`, `Phần`, `% đã sử dụng`, tìm kiếm cả `Tên thương mại`, chọn checklist đề xuất gọi hàng (`SL đề xuất <= Còn lại`) và xuất Excel.

---

## 3. Điểm Mở Rộng Cần Hoàn Thiện Thêm

- **Cột 7 (`Cảnh báo hết thầu`) của VTTH:** Cần cung cấp file/sheet nguồn chứa số lượng dùng để cảnh báo, khóa map (`Mã`), và công thức/ngưỡng kích hoạt cảnh báo.
- Xác nhận thêm cấu trúc cột thực tế (header dòng nào, thứ tự cột) của sheet `Ban nhap thong tin VTTH` nếu có thay đổi.
