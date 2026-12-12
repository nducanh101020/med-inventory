# Kế Hoạch & Đặc Tả Nghiệp Vụ — Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard)

> **Trạng thái tài liệu:** Đã chốt đặc tả chi tiết cho **Màn hình 2 (Quản Lý Kho Lẻ)**, **Màn hình 3 (Quản Lý Kho Chính)** và **Màn hình 4 (Quản Lý Thầu & Tiếp Liệu)**. **Màn hình 1 (Dashboard Tổng Quan)** và các file CSV/hook mở rộng được giữ khung chờ bổ sung ở bước tiếp theo.  
> **Phạm vi hiện tại:** Đặc tả nghiệp vụ, cấu trúc dữ liệu nguồn từ Google Sheets, quy tắc chuẩn hóa/hiển thị và xuất Excel (chưa chốt tech stack triển khai).

---

## 1. Tổng Quan 4 Màn Hình Chính

| STT | Tên màn hình | Mục tiêu nghiệp vụ | Trạng thái đặc tả |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard Tổng Quan** | Tổng hợp KPI tồn kho, biến động giá trị theo thời gian, so sánh sử dụng Khoa Phòng & cảnh báo tổng hợp | *Chờ bổ sung* |
| 2 | **Quản Lý Kho Lẻ (Xuất – Nhập – Tồn)** | Đọc cột `A:Y` sheet `XNT_KHOLE` nối khóa `ID VT` (`A` ↔ `D`) với `nhap_su_dung_kho_le` (cột `H`, `I`, `K`, `P`) | **Đã chốt chi tiết (Mục 3)** |
| 3 | **Quản Lý Kho Chính** | Đọc bảng `TongHop` (`A:K`); bấm Cột `B` xem lịch sử `NhapKho` & `XuatKho`; cảnh báo date lấy từ Cột `H` (`NhapKho`) nối theo `Mã VT` | **Đã chốt chi tiết (Mục 4)** |
| 4 | **Quản Lý Thầu & Tiếp Liệu** | Theo dõi thông tin gói thầu, tiến độ thực hiện VTTH, cảnh báo hết thầu & xuất danh mục Excel | **Đã chốt chi tiết (Mục 2)** |

---

## 2. Đặc Tả Chi Tiết Màn Hình 4: Theo Dõi Thầu & Tiếp Liệu

### 2.1. Nguồn Dữ Liệu Đầu Vào

Dữ liệu của Màn hình 4 lấy từ Google Spreadsheet `Quan ly xuat nhap VT -2026` (kết hợp thêm 1 nguồn sheet khác cho cột cảnh báo sẽ bổ sung sau):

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

---

### 2.2. Dữ Liệu Tham Chiếu Hiện Có Từ `Thông tin gói thầu`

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

---

### 2.3. Cấu Trúc Bảng Hiển Thị Chính (7 Cột)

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

---

### 2.4. Bộ Lọc, Tìm Kiếm & Giao Diện Bố Cục Đề Xuất

1. **Khu vực tóm tắt phía trên (từ `Thông tin gói thầu` + tổng hợp bảng VTTH):**
   - Thẻ tổng số gói/phần thầu (`7 phần`), tổng giá trị hợp đồng, tổng số mặt hàng VTTH đang theo dõi.
   - Cho phép xem nhanh thông tin hợp đồng theo từng `Đơn vị cung cấp` (`Việt Đông`, `Lê Lợi`, `Thiết bị và Dụng cụ Y khoa`) hoặc `Phần` (`NS26`..`HC26`).
2. **Thanh công cụ tìm kiếm & bộ lọc kết hợp (AND):**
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

---

### 2.5. Nghiệp Vụ Xuất File Excel Từ Dữ Liệu Cột Danh Mục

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

## 3. Đặc Tả Chi Tiết Màn Hình 2: Quản Lý Kho Lẻ (Sheet `XNT_KHOLE` & `nhap_su_dung_kho_le`)

### 3.1. Nguồn Dữ Liệu Đầu Vào

Dữ liệu của Màn hình 2 tổng hợp từ **2 sheet** trong cùng file Google Spreadsheet `Quan_ly_su_dung_Vat_tu_Hoa_chat_Benh_Vien_12_10`, liên kết với nhau qua khóa **`ID VT` (`XNT_KHOLE!A` ↔ `nhap_su_dung_kho_le!D`)**:

1. **Sheet chính 1: `XNT_KHOLE` (vùng cột `A:Y`)** *(cùng cấu trúc 25 cột với file CSV `TONG_HOP_DMC_KHOA.csv`, riêng cột `A` là **`ID VT`**)*
   - **Dòng 1–4 (Metadata & ghi chú kỳ):**
     - Tiêu đề báo cáo: *Báo cáo tổng hợp sử dụng theo danh mục dùng chung và từng khoa phòng* (tổng hợp từ 2 phân hệ: Nhập sử dụng Kho chính & Kho lẻ Tây Y).
     - Dòng 3 chứa thông tin kỳ mặc định trên sheet (`Từ ngày: 01/01/2026`, `Đến ngày: 02/01/2027`, `Tổng danh mục: 277`, `Tổng xuất viện: 510.333`) và ghi chú cột R (*"Tính tổng tiền của 1 danh mục dùng chung, có thể truy xuất theo giá trị thời gian cài đặt"*).
   - **Dòng 6 (Header chuẩn 25 cột `A:Y`):**
     - **6 cột thông tin danh mục (`A:F`):** `ID VT` (A — khóa liên kết với `nhap_su_dung_kho_le`), `Tên danh mục dùng chung` (B), `Đơn vị tính` (C), `Loại vật tư, hóa chất` (D), `Mã danh mục BHYT` (E), `Quy cách` (F). *(Ghi chú: ở sheet `TONG_HOP_DMC_KHOA` phục vụ các màn hình sau, cột A là `Mã DMC`).*
     - **18 cột phân bổ theo Khoa/Phòng (`G:X`):** `Khoa Khám bệnh`, `Khoa Nội`, `Khoa Ngoại`, `Khoa Dược`, `Khoa Xét nghiệm`, `Khoa Chẩn đoán hình ảnh`, `Khoa Vật tư - Thiết bị y tế`, `Khoa Gây mê hồi sức`, `Khoa Phục hồi chức năng`, `Khoa Sản`, `Khoa Hồi sức chống độc`, `Khoa Lão khoa`, `Khoa Nhi`, `Khoa Châm cứu`, `Khoa Ngũ Quan`, `Khoa Phòng khám A`, `Phòng điều dưỡng, KHTH, dinh dưỡng`, `Khác`.
     - **Cột tổng (`Y`):** `Tổng cộng`.
   - **Dòng 7–283:** **277 dòng** dữ liệu danh mục VTTH / Hóa chất (`88 dòng` có `Tổng cộng = 0`).
   - **Dòng 301:** Dòng tổng kết **`TỔNG CỘNG TOÀN VIỆN`** (tổng cộng `510.333`, dùng cho thẻ KPI / hàng tổng, không trộn vào danh sách mặt hàng).
2. **Sheet chi tiết giao dịch: `nhap_su_dung_kho_le`** *(cùng file Google Sheet)*
   - Lưu lịch sử giao dịch Xuất / Hoàn theo từng ngày và từng Khoa/Phòng, liên kết 1–nhiều với `XNT_KHOLE` qua **`ID VT` (Cột `D`)**.
   - Các cột nghiệp vụ đã chốt:
     - **Cột `D` (Khóa liên kết):** **`ID VT`** — nối với cột **`A` (`ID VT`)** của `XNT_KHOLE`.
     - **Thời gian & đối tượng:** Cột Ngày tháng giao dịch, cột Khoa/Phòng *(vị trí cột cụ thể xác nhận thêm khi có CSV mẫu)*; cột `Ma_DMC` dùng phục vụ liên kết cho các màn hình sau.
     - **Cột `H`:** Số lượng **Xuất**
     - **Cột `I`:** Số lượng **Hoàn**
     - **Cột `K`:** **`Giá trị sử dụng`** — đã là giá trị tiền **thực dùng sau khi trừ Hoàn** trên từng dòng giao dịch, dùng để tổng hợp lên cột **`Tổng tiền`** trên bảng chính (`Tổng tiền[ID VT] = SUM(K)` theo điều kiện `nhap_su_dung_kho_le!D == XNT_KHOLE!A` trong khoảng ngày lọc).
     - **Cột `P`:** **`Ghi chú`** — ghi rõ phân tách chuyên khoa thuộc **Khoa Ngũ Quan** (`Da liễu`, `RHM`, `TMH`) và ghi chú **`Tủ trực`** các khoa.
3. **Nguồn bổ sung (Nếu phát sinh thêm):**
   - Bộ lọc ngày tháng (`Từ ngày – Đến ngày`) ngoài việc đọc trực tiếp ngày giao dịch trên `nhap_su_dung_kho_le` có thể kết hợp thêm file khác nếu người dùng bổ sung sau.

---

### 3.2. Quy Tắc Làm Sạch & Chuẩn Hóa Dữ Liệu

Qua kiểm tra file CSV thực tế (`277` dòng dữ liệu mẫu cùng cấu trúc 25 cột `A:Y`) và quy tắc của `XNT_KHOLE` / `nhap_su_dung_kho_le`, bộ đọc dữ liệu phải xử lý các trường hợp sau:

1. **Xác định vùng dữ liệu `XNT_KHOLE`:** Đọc header tại dòng 6 (`A6:Y6`); bỏ qua dòng metadata (1–4), dòng trống (dòng 5 và dòng 284–300); tách riêng dòng `TỔNG CỘNG TOÀN VIỆN` (dòng 301).
2. **Xử lý khóa `ID VT` và dòng trùng mã:** Nếu dữ liệu thực tế có mã ở cột `A` xuất hiện nhiều hơn 1 dòng (tương tự file CSV mẫu có `DMC013`: 2 dòng, `DMC050`: 2 dòng, `DMC055`: 3 dòng — khác tên hoặc khác đơn vị tính), **không gộp** làm mất dòng trên bảng chính; dùng khóa hiển thị duy nhất kết hợp (`rowIndex` hoặc `ID VT + Tên danh mục dùng chung + Đơn vị tính`) để giữ nguyên cả `277` dòng chi tiết. Khi map với `nhap_su_dung_kho_le` theo `ID VT` (`XNT_KHOLE!A` = `nhap_su_dung_kho_le!D`), ưu tiên đối chiếu thêm `Tên` / `ĐVT` nếu phát sinh trùng `ID VT`.
3. **Chuẩn hóa số lượng & số tiền:**
   - Khi đọc từ CSV/Sheet (dạng ngăn cách hàng nghìn bằng dấu chấm `.` như `1.524`, `12.965`, `510.333`), parse về kiểu số (`number`) để tính toán/sắp xếp.
   - **Khi hiển thị lên giao diện/bảng/KPI luôn định dạng ngăn cách hàng nghìn bởi dấu chấm (`.`)** theo chuẩn Việt Nam (cho cả `Tổng cộng`, `SL Xuất (H)`, `SL Hoàn (I)`, và `Tổng tiền / Giá trị sử dụng (K)`).
4. **Công thức `Tổng tiền` từ cột `K` (`nhap_su_dung_kho_le`):**
   - Mỗi dòng trong `nhap_su_dung_kho_le` đã ghi sẵn `Giá trị sử dụng` thực dùng (đã trừ phần Hoàn ở cột `I`).
   - Do đó, `Tổng tiền` của mỗi `ID VT` = `SUM(cột K)` của các dòng trong `nhap_su_dung_kho_le` có `cột D == XNT_KHOLE!A` (trong khoảng `Từ ngày – Đến ngày` đang lọc).
5. **Chuẩn hóa `Loại vật tư, hóa chất` (Cột D) & khoảng trắng:**
   - Trên file mẫu gồm `Vật tư` (136 dòng), `Hóa chất` (103 dòng), `Vật tư y dụng cụ khác` (25 dòng), và `13 dòng` để trống (chuẩn hóa thành `"Chưa phân loại"`).
   - Trim khoảng trắng đầu/cuối ở `ID VT`, `Tên danh mục dùng chung` (VD: `" Quả bóp huyết áp"`, `" CALIBRATOR (HUMAN))"`) và các cột text trước khi join/tìm kiếm.

---

### 3.3. Cấu Trúc Hiển Thị 2 Lớp: Bảng Chính & Chi Tiết Lịch Sử / 18 Khoa Phòng

Để màn hình gọn, dễ thao tác (tránh phải kéo ngang 25 cột trên bảng chính), Màn hình 2 chia thành **2 lớp hiển thị**:

#### Lớp 1: Bảng chính (hiển thị mặc định)
| Thứ tự | Tên cột hiển thị | Nguồn dữ liệu | Định dạng & Ghi chú |
| :-: | :--- | :--- | :--- |
| 1 | **ID VT** | Cột `A` (`XNT_KHOLE`) | Chuỗi, căn trái; **khóa chính liên kết với cột `D` (`nhap_su_dung_kho_le`)** & tìm kiếm |
| 2 | **Tên danh mục dùng chung** | Cột `B` (`XNT_KHOLE`) | Chuỗi, căn trái; **bấm vào dòng để mở chi tiết lịch sử Xuất/Hoàn & phân bổ Khoa/Phòng** |
| 3 | **Đơn vị tính** | Cột `C` (`XNT_KHOLE`) | Chuỗi, căn giữa |
| 4 | **Loại vật tư, hóa chất** | Cột `D` (`XNT_KHOLE`) | Nhãn/Tag phân loại (`Vật tư`, `Hóa chất`, `Vật tư y dụng cụ khác`, `Chưa phân loại`) |
| 5 | **Mã danh mục BHYT** | Cột `E` (`XNT_KHOLE`) | Chuỗi, căn trái (hiển thị `-` nếu trống) |
| 6 | **Quy cách** | Cột `F` (`XNT_KHOLE`) | Chuỗi, căn trái (hiển thị `-` nếu trống) |
| 7 | **Tổng cộng** | Cột `Y` (`XNT_KHOLE`) | Số lượng, định dạng dấu chấm `.` |
| 8 | **Tổng tiền** | `SUM(cột K)` từ `nhap_su_dung_kho_le` theo `cột D = ID VT` | Số tiền VNĐ, định dạng dấu chấm `.` (VD: `12.500.000 đ`) |

#### Lớp 2: Cửa sổ chi tiết khi bấm vào từng Tên vật tư / hóa chất (Drill-down Drawer / Modal)
Khi người dùng bấm vào một dòng trên bảng chính, mở cửa sổ chi tiết gồm **2 phần (2 tab hoặc 2 khối xếp tầng)**:

1. **Khối A — Lịch sử Xuất & Hoàn chi tiết theo ngày (`nhap_su_dung_kho_le`, lọc theo `cột D = ID VT`):**
   - Hiển thị lịch sử giao dịch theo từng ngày (mặc định sắp xếp ngày mới nhất lên đầu), có bộ lọc theo `Khoa / Phòng` ngay trong cửa sổ chi tiết:
     - `Ngày tháng`
     - `Khoa / Phòng`
     - `Số lượng Xuất` (**Cột `H`**)
     - `Số lượng Hoàn` (**Cột `I`** — làm nổi bật nếu `> 0`)
     - `Thực dùng` (`H - I`)
     - `Giá trị sử dụng` (**Cột `K`**, định dạng dấu chấm `.`)
     - **`Ghi chú` (Cột `P` — Bắt buộc làm nổi bật):**
       - Hiển thị rõ ràng dưới dạng badge/thẻ màu hoặc cột highlight riêng, **không bị cắt chữ (no truncate)**.
       - Tự động nhận diện và gắn nhãn nổi bật đối với:
         - **3 chuyên khoa thuộc Khoa Ngũ Quan:** **`Da liễu`**, **`RHM`**, **`TMH`** (tách rõ để không lẫn vào nhau khi cùng nằm dưới nhóm Khoa Ngũ Quan).
         - **Nhóm tủ trực:** **`Tủ trực`** các khoa (hiển thị badge lưu ý rõ ràng để đối chiếu tồn tủ trực từng khoa).
2. **Khối B — Tổng hợp phân bổ theo 18 Khoa/Phòng (`XNT_KHOLE`, cột `G:X`):**
   - Bảng tổng hợp theo từng Khoa/Phòng: `STT`, `Tên Khoa / Phòng`, `Số lượng sử dụng` (ngăn cách `.`), `Tỷ trọng (%)` trên `Tổng cộng`, và `Tổng giá trị sử dụng` (tổng `cột K` theo Khoa/Phòng).
   - Riêng dòng **`Khoa Ngũ Quan`** có thể xổ nhánh / hiển thị tóm tắt phân tách theo **`Da liễu`**, **`RHM`**, **`TMH`** và ghi chú **`Tủ trực`** tổng hợp từ cột `P` của `nhap_su_dung_kho_le`.
   - Có nút bật/tắt nhanh *"Chỉ hiện khoa có phát sinh (> 0)"*.

---

### 3.4. Bộ Lọc, Tìm Kiếm & Xuất Excel Của Màn Hình 2

1. **Khu vực KPI tóm tắt phía trên:**
   - `Tổng danh mục` (VD: `277` hoặc số mục khớp bộ lọc), `Tổng số lượng xuất` (từ dòng `TỔNG CỘNG TOÀN VIỆN` / tổng cột `Y` đang lọc: `510.333`), và **`Tổng giá trị sử dụng (VNĐ)`** (tổng cột `K` từ `nhap_su_dung_kho_le`, ngăn cách dấu chấm `.`).
2. **Thanh công cụ tìm kiếm & bộ lọc kết hợp (`AND`):**
   - **Tìm kiếm nhanh:** Tìm không phân biệt hoa/thường và không dấu theo `ID VT`, `Tên danh mục dùng chung`, `Mã danh mục BHYT`.
   - **Lọc theo `Loại vật tư, hóa chất`:** Chọn `Tất cả`, `Vật tư`, `Hóa chất`, `Vật tư y dụng cụ khác`, hoặc `Chưa phân loại`.
   - **Lọc theo `Khoa / Phòng`:** Chọn 1 (hoặc nhiều) trong 18 Khoa/Phòng để chỉ hiển thị các danh mục có phát sinh sử dụng (`> 0`) tại khoa/phòng đó (kèm tùy chọn lọc theo chuyên khoa `Da liễu` / `RHM` / `TMH` / `Tủ trực` từ cột `P` khi xem lịch sử).
   - **Nút bật/tắt `Ẩn mục chưa phát sinh (= 0)`:** Lọc bỏ/hiện lại `88 dòng` có `Tổng cộng = 0`.
   - **Cụm lọc khoảng ngày (`Từ ngày – Đến ngày`):** Lọc theo ngày giao dịch của `nhap_su_dung_kho_le` (hoặc nguồn ngày bổ sung sau) để cập nhật động `Tổng tiền (cột K)` và bảng lịch sử chi tiết.
3. **Nghiệp vụ Xuất Excel (`.xlsx`):**
   - Tôn trọng tập dữ liệu đang được tìm kiếm/lọc trên màn hình, hỗ trợ 3 chế độ:
     - **Xuất bảng gọn:** `STT`, `ID VT`, `Tên danh mục dùng chung`, `Đơn vị tính`, `Loại vật tư, hóa chất`, `Mã danh mục BHYT`, `Quy cách`, `Tổng cộng`, `Tổng tiền`.
     - **Xuất ma trận đầy đủ (`A:Y` + Tổng tiền):** Xuất đủ 25 cột gồm cả 18 Khoa/Phòng, cột `Tổng tiền`, và dòng tổng cộng cuối bảng.
     - **Xuất lịch sử chi tiết Xuất/Hoàn (trong cửa sổ chi tiết 1 mặt hàng):** Xuất đầy đủ `Ngày tháng`, `Khoa / Phòng`, `SL Xuất (H)`, `SL Hoàn (I)`, `Giá trị sử dụng (K)`, và `Ghi chú (P)` (giữ nguyên ghi chú `Da liễu`, `RHM`, `TMH`, `Tủ trực`).

---

## 4. Đặc Tả Chi Tiết Màn Hình 3: Quản Lý Kho Chính (`TongHop`, `NhapKho`, `XuatKho`)

### 4.1. Nguồn Dữ Liệu Đầu Vào

Dữ liệu của Màn hình 3 hiển thị trên **1 bảng chính duy nhất** từ sheet **`TongHop` (`A:K`)**, kết hợp **2 sheet liên kết theo khóa `Mã VT`**:

1. **Sheet chính: `TongHop` (vùng cột `A:K` — 11 cột)** *(trong Google Spreadsheet `The_kho_dien_tu_CSDL`)*
   - **Tài liệu tham chiếu quy chuẩn dữ liệu:** File `The_kho_dien_tu_CSDL - Báo Cáo Quý.csv` *(Báo cáo kiểm kê tồn kho vật tư y tế tại thời điểm `30/09/2026`, bộ phận Kho Vật tư - Thiết bị y tế)* — không hiển thị thành tab kiểm kê riêng, mà dùng làm mẫu chuẩn hóa cho `Mã VT`, `Tên VT`, `Số Lô`, `Hạn Dùng`, số lượng tồn.
   - **Cột `B` (`Tên VT` / Tên vật tư - hóa chất):** Là cột kích hoạt **Drill-down** — khi bấm vào từng tên vật tư - hóa chất ở cột `B`, mở cửa sổ chi tiết thể hiện rõ ràng cả **lịch sử nhập kho (`NhapKho`)** và **lịch sử xuất kho (`XuatKho`)**.
   - **Khung 11 cột chuẩn (`A:K`) của sheet `TongHop`:** *(tạm sử dụng để chốt logic hiển thị; sẽ đối chiếu lại đúng tên cột/thứ tự thực tế của từng cột A–K khi có file CSV của sheet `TongHop`)*

| Cột | Tên cột (khung chuẩn) | Kiểu dữ liệu & Định dạng | Ghi chú nghiệp vụ |
| :-: | :--- | :--- | :--- |
| **A** | `Mã VT` | Chuỗi (`string`), căn trái | **Khóa liên kết** sang `NhapKho` và `XuatKho`; giữ dạng chuỗi (có cả `QUA002`, `BOM047` lẫn `281`, `285`) |
| **B** | `Tên VT` | Chuỗi (`string`), căn trái | **Bấm vào để xem lịch sử `NhapKho` & `XuatKho`**; trim khoảng trắng đầu/cuối; không dùng làm khóa gộp |
| **C** | `ĐVT` | Chuỗi (`string`), căn giữa | Đơn vị tính chuẩn của Kho Chính |
| **D** | `Số Lô` | Chuỗi (`string`), căn trái | Có thể trống đối với vật tư/thiết bị không theo lô |
| **E** | `Hạn Dùng` | Ngày (`DD/MM/YYYY`), căn giữa | Có thể trống hoặc ghi mốc dài hạn `31/12/2050` |
| **F** | `Tồn đầu` | Số (`number`), ngăn cách dấu `.` | Số lượng tồn đầu kỳ |
| **G** | `Nhập` | Số (`number`), ngăn cách dấu `.` | Số lượng nhập Kho Chính trong kỳ |
| **H** | `Xuất` | Số (`number`), ngăn cách dấu `.` | Số lượng xuất Kho Chính (sang Kho Lẻ / sử dụng) trong kỳ |
| **I** | `Tồn cuối` | Số (`number`), ngăn cách dấu `.` | Công thức kiểm tra: `Tồn đầu + Nhập - Xuất` |
| **J** | `Đơn giá` | Số tiền VNĐ, ngăn cách dấu `.` | Đơn giá theo vật tư/lô |
| **K** | `Thành tiền` | Số tiền VNĐ, ngăn cách dấu `.` | Giá trị tồn kho cuối kỳ (`Tồn cuối × Đơn giá` hoặc đọc trực tiếp từ sheet) |

2. **Sheet lịch sử nhập kho & nguồn cảnh báo date: `NhapKho`** *(đã kiểm tra từ CSV mẫu `The_kho_dien_tu_CSDL - NhapKho.csv`, 12 cột `A:L`, liên kết qua `ID vật tư` cột `E`)*
   - **Vai trò kép:**
     1. Cung cấp chi tiết các đợt **nhập kho** khi người dùng bấm vào **Cột `B` (Tên vật tư - hóa chất)** trên bảng `TongHop`.
     2. **Cột `H` (`Hạn sử dụng`) của `NhapKho`** là nguồn dữ liệu chính để tính cột **`Cảnh báo date`** trên bảng chính Màn hình 3 (nối theo `Mã VT` ↔ `E: ID vật tư`).
   - **Cấu trúc cột thực tế (`A:L`):** `A: STT`, `B: Ngày nhập`, `C: Số hóa đơn`, `D: Số chứng từ`, `E: ID vật tư`, `F: Tên vật tư / hóa chất`, `G: Lô date`, `H: Hạn sử dụng`, `I: Số lượng`, `J: Đơn giá`, `K: Thành tiền`, `L: Đơn vị tính`.
   - Nếu một `Mã VT` có nhiều đợt nhập/lô trong `NhapKho`, hệ thống gom các mốc `Hạn sử dụng` hợp lệ tại `NhapKho!H` (loại trừ ô trống và mốc `>= 2050` như `31/12/2050`) và lấy **mốc `Hạn sử dụng` gần nhất** để cảnh báo sớm nhất.

3. **Sheet lịch sử xuất kho: `XuatKho`** *(đã kiểm tra từ CSV mẫu `The_kho_dien_tu_CSDL - XuatKho.csv`, 12 cột `A:L`, liên kết qua `ID VT` cột `D`)*
   - Cung cấp chi tiết toàn bộ các đợt **xuất kho** từ Kho Chính khi người dùng bấm vào **Cột `B` (Tên vật tư - hóa chất)** trên bảng `TongHop`.
   - **Cấu trúc cột thực tế (`A:L`):** `A: STT`, `B: Ngày sử dụng`, `C: Số phiếu`, `D: ID VT`, `E: Tên vật tư / hóa chất`, `F: Loại vật tư`, `G: Khoa phòng`, `H: Đơn vị tính`, `I: Số lượng sử dụng`, `J: Đơn giá`, `K: Giá trị sử dụng`, `L: Ghi chú`.
   - **Lưu ý dữ liệu thực tế:** Cột `G: Khoa phòng` bao gồm cả các khoa lâm sàng/cận lâm sàng lẫn `Kho lẻ tây y`, `Kho lẻ nội trú`. Cột `D: ID VT` có nhiều dòng viết **chữ thường** (VD: `ure019`, `ban057`) trong khi `TongHop`/`NhapKho` viết **chữ hoa** (`URE019`, `BAN057`).
4. **Sheet danh mục vật tư: `DM_VatTu`** *(cùng file Google Spreadsheet `The_kho_dien_tu_CSDL` — **đã cập nhật thêm cột `K` = `Loại vật tư`**)*
   - Cung cấp giá trị **`Loại vật tư`** cho từng mã vật tư trên bảng chính `TongHop`, nối vào bằng **khóa mã vật tư** (`DM_VatTu` ↔ `TongHop!A`), chuẩn hoá `.trim().toUpperCase()` khi đối chiếu (xem §4.2.2).
   - Vì nằm **cùng file** với `TongHop`/`NhapKho`/`XuatKho` nên đọc chung **1 lần `batchGet`** (4 range) — không phát sinh truy cập chéo file kho lẻ, không phụ thuộc quyền đọc file `Quan_ly_su_dung_Vat_tu_Hoa_chat_Benh_Vien_12_10`.
   - **Hiển thị:** cột `Loại vật tư` đặt **ngay sau `ĐVT`** (đồng bộ vị trí tương đối với Màn hình 2 — Kho Lẻ), trước khối cột số liệu tồn kho.
   - **Quy tắc ánh xạ (đã chốt 12/2026):** tên tab `DM_VatTu`, cột `K` = `Loại vật tư`; **mã vật tư trùng khớp với `TongHop!A`** nên join được. Trùng mã → lấy **dòng đầu tiên**; mã không có trong `DM_VatTu` → hiển thị `-` (không fallback sang `XuatKho!F`).
   - **Đồng bộ 2 bản sao danh mục:** `DM_VatTu` tồn tại ở cả file kho lẻ (bản gốc) và file kho chính (bản sao đã thêm cột `K`). Màn hình Kho Chính **chỉ dùng bản trong file kho chính**; việc cập nhật bản sao khi danh mục gốc thay đổi là **thao tác thủ công của bệnh viện** — không có cơ chế tự đồng bộ.
   - **Cấu hình:** range của tab này là **1 slot cấu hình được** trong `/settings` (cùng cơ chế với `TongHop`/`NhapKho`/`XuatKho`), không hardcode.

---

### 4.2. Quy Tắc Làm Sạch & Chuẩn Hóa Dữ Liệu Kho Chính

Qua kiểm tra mẫu thực tế từ `The_kho_dien_tu_CSDL - Báo Cáo Quý.csv`, bộ đọc `TongHop` (`A:K`), `NhapKho` và `XuatKho` áp dụng các quy tắc sau:

1. **Nhận diện dòng dữ liệu & làm sạch header:** Trim khoảng trắng ở tên cột (trong `NhapKho.csv`, các cột `I`, `J`, `K` có khoảng trắng hai đầu: `" Số lượng "`, `" Đơn giá "`, `" Thành tiền "`). Bỏ qua dòng tiêu đề báo cáo phía trên (tương tự dòng 1–5 của `Báo Cáo Quý`), dòng trống và các dòng cuối bảng chỉ chứa khoảng trắng ở các cột số (`"  "`).
2. **Chuẩn hóa khóa liên kết `Mã VT` / `ID vật tư` / `ID VT`:**
   - **Bắt buộc chuẩn hóa `.trim().toUpperCase()`** khi đối chiếu giữa `TongHop!A` (`Mã VT`), `NhapKho!E` (`ID vật tư`) và `XuatKho!D` (`ID VT`), vì thực tế `XuatKho.csv` có nhiều mã viết thường (`ure019`, `ban057`, `sul008`) trong khi `NhapKho.csv` viết hoa (`URE019`). Giữ nguyên dấu tiếng Việt/ký tự đặc biệt như mã `BỘ 001` trong `NhapKho.csv`.
   - **Bảo toàn từng dòng `Mã VT` + `Số Lô` trên bảng chính:** Dữ liệu thực tế có nhiều `Mã VT` khác nhau nhưng trùng `Tên VT` (VD: `Bơm tiêm MPV sử dụng một lần 50ml` có 3 mã `BOM020`, `BOM032`, `BOM036`; `Bơm tiêm MPV sử dụng một lần 5ml` có `BOM040`, `BOM049`). Giữ nguyên từng dòng chi tiết theo `Mã VT` + `Số Lô` (+ `rowIndex`), không gộp theo tên.
3. **Chuẩn hóa số lượng & số tiền:** Trim khoảng trắng bao quanh số (VD: `"  1.300 "`, `"  16.800.000 "` trong `NhapKho`/`XuatKho`), parse chuỗi có dấu chấm ngăn cách hàng nghìn (VD: `1.252`, `15.021`, `52.300`) về kiểu số khi tính toán, và **khi hiển thị luôn định dạng ngăn cách hàng nghìn bởi dấu chấm (`.`)** theo chuẩn Việt Nam (cho cả số lượng và tiền).
4. **Chuẩn hóa `Hạn sử dụng` (`DD/MM/YYYY`) từ `TongHop` và `NhapKho!H`:**
   - Parse ngày theo định dạng Việt Nam `DD/MM/YYYY` (tránh nhầm tháng/ngày theo chuẩn Mỹ `MM/DD/YYYY`).
   - Các ô để trống hoặc có năm `>= 2050` (VD: `31/12/2050` ở `Giấy in nhiệt 5,5 cm` dòng 31–32 `NhapKho.csv` và `Bộ đổi nguồn`, `Bóng đèn hồng ngoại`, `Canuy` trong `Báo Cáo Quý.csv`) được đánh dấu là **không áp dụng hạn dùng thông thường**, không tính vào cảnh báo cận date.

---

### 4.3. Nghiệp Vụ Cảnh Báo Date (Từ `NhapKho!H`), Cảnh Báo Tồn Kho & Drill-Down `NhapKho` / `XuatKho`

1. **Cột `Cảnh báo date` (lấy ngày `Hạn Sử Dụng` từ Cột `H` sheet `NhapKho` theo `Mã VT`):**
   - **Không áp dụng / Dài hạn** *(xám)*: `NhapKho!H` bị trống, không có dữ liệu khớp `Mã VT`, hoặc có năm `>= 2050` (`31/12/2050`).
   - **Đã hết hạn** *(đỏ đậm)*: `Hạn Sử Dụng <= ngày hiện tại` (và `Tồn cuối > 0`).
   - **Cận date `<= 3 tháng`** *(đỏ)*: còn lại từ `1` đến `90 ngày` (hoặc `<= 3 tháng`) tính đến ngày hiện tại.
   - **Sắp hết hạn `3–6 tháng`** *(vàng/cam)*: còn lại trên `3 tháng` đến `6 tháng`.
   - **Còn hạn** *(xanh lá)*: còn lại trên `6 tháng` (và `< năm 2050`).
   - Hiển thị kèm ngày `Hạn Sử Dụng` lấy từ `NhapKho!H` + số ngày còn lại (VD: `Cận date (15/01/2027 - còn 43 ngày)`).
2. **Cảnh báo Tồn kho (`Trạng thái Tồn kho`):**
   - **Hết hàng** *(đỏ)*: `Tồn cuối <= 0`.
   - **Dưới định mức / Tồn thấp** *(vàng)*: `0 < Tồn cuối <= ngưỡng tồn tối thiểu` *(cho phép nhập ngưỡng cảnh báo chung hoặc cấu hình theo mã)*.
   - **Đủ tồn** *(xanh)*: `Tồn cuối > ngưỡng tồn tối thiểu`.
3. **Drill-down Lịch sử Nhập & Xuất kho (khi bấm vào Tên VT-HC ở Cột `B` sheet `TongHop`):**
   - Mở Drawer/Modal chi tiết hiển thị thông tin tóm tắt mặt hàng (`Mã VT`, `Tên VT`, `ĐVT`, `Tồn đầu`, `Tổng Nhập`, `Tổng Xuất`, `Tồn cuối`, `Cảnh báo date` từ `NhapKho!H`).
   - Chia thành **2 Tab rõ ràng** *(lọc theo `Mã VT` đã chuẩn hóa `.trim().toUpperCase()`, mặc định sắp xếp ngày mới nhất lên đầu)*:
     - **Tab 1 — Lịch sử Nhập kho (`NhapKho`, cột `A:L`):** `Ngày nhập` (`B`), `Số hóa đơn` (`C`), `Số chứng từ` (`D`), `Lô date` (`G`), `Hạn sử dụng` (`H`), `Số lượng` (`I`), `Đơn vị tính` (`L`), `Đơn giá` (`J`), `Thành tiền` (`K`), kèm tổng kết *Tổng số lần nhập / Tổng SL nhập / Tổng giá trị nhập (`.`)*.
     - **Tab 2 — Lịch sử Xuất kho (`XuatKho`, cột `A:L`):** `Ngày sử dụng` (`B`), `Số phiếu` (`C`), `Khoa phòng` (`G` — gồm cả `Kho lẻ tây y`, `Kho lẻ nội trú` và các khoa), `Đơn vị tính` (`H`), `Số lượng sử dụng` (`I`), `Đơn giá` (`J`), `Giá trị sử dụng` (`K`), `Ghi chú` (`L`), kèm lọc theo `Khoa phòng` / khoảng ngày và tổng kết *Tổng số lần xuất / Tổng SL xuất / Tổng giá trị xuất (`.`)*.

---

### 4.4. Bộ Lọc, Tìm Kiếm, KPI & Xuất Excel Của Màn Hình 3

1. **Thẻ KPI tóm tắt phía trên:**
   - `Tổng số mặt hàng / lô` (`TongHop`), `Tổng giá trị tồn kho (VNĐ)` (`SUM(Thành tiền)`, định dạng dấu chấm `.`), số mặt hàng **`Đã hết hạn / Cận date <= 3 tháng`** (tính từ `NhapKho!H`), và số mặt hàng **`Hết hàng (Tồn cuối = 0)`**.
2. **Thanh công cụ tìm kiếm & bộ lọc kết hợp (`AND`):**
   - **Tìm kiếm nhanh:** Tìm không dấu, không phân biệt hoa/thường theo `Mã VT`, `Tên VT`, `Số Lô`.
   - **Lọc theo `Cảnh báo date` (`NhapKho!H`):** `Tất cả`, `Đã hết hạn`, `Cận date <= 3 tháng`, `Sắp hết hạn 3–6 tháng`, `Còn hạn`, `Không áp dụng / Dài hạn`.
   - **Lọc theo Trạng thái Tồn kho:** `Tất cả`, `Hết hàng (= 0)`, `Dưới định mức`, `Còn tồn (> 0)`.
   - **Lọc theo `Loại vật tư` (`DM_VatTu!K`):** `Tất cả` + danh sách loại có thực tế trong dữ liệu đang lọc (VD: `Vật tư`, `Hóa chất`, `Vật tư y dụng cụ khác`).
   - **Sắp xếp (Sort):** Hỗ trợ sort nhanh theo `Hạn Sử Dụng` (`NhapKho!H`, ưu tiên cận date nhất lên đầu), `Tồn cuối`, `Thành tiền`.
3. **Nghiệp vụ Xuất Excel (`.xlsx`):**
   - **Xuất bảng chính:** Xuất đúng danh sách đang lọc/tìm kiếm, gồm `STT` + 11 cột `A:K` của `TongHop` + cột `Loại vật tư` (nguồn `DM_VatTu!K`, đặt ngay sau `ĐVT`) + 2 cột trạng thái (`Cảnh báo date` từ `NhapKho!H`, `Trạng thái Tồn kho`).
   - **Xuất lịch sử Nhập / Xuất (trong cửa sổ chi tiết Cột `B`):** Hỗ trợ nút xuất Excel riêng cho Tab `Lịch sử Nhập kho (NhapKho)` và Tab `Lịch sử Xuất kho (XuatKho)` của `Mã VT` đang xem.
   - Giữ `Mã VT` và `Số Lô` ở dạng Text để tránh Excel tự cắt số `0` đầu hoặc biến đổi định dạng số lô.

---

## 5. Khung Chờ Bổ Sung Cho Các Phần Tiếp Theo

Để hoàn thiện toàn bộ hệ thống 4 màn hình, các thông tin cần bổ sung tiếp gồm:

1. **Màn hình 1 — Dashboard Tổng Quan:**
   - Danh sách thẻ KPI tổng hợp (Tổng giá trị tồn Kho Chính/Kho Lẻ, xu hướng biến động theo tháng, cảnh báo hết thầu/cận date).
   - Có thể tích hợp biểu đồ **So sánh giá trị sử dụng từng Khoa Phòng** ngay trong Dashboard Tổng Quan (tổng hợp từ `Ma_DMC`, `TONG_HOP_DMC_KHOA` và cột `K`/`P` của `nhap_su_dung_kho_le`).
2. **Hoàn thiện chi tiết đầu vào cho Màn hình 3 (`TongHop`, `NhapKho`, `XuatKho`, `DM_VatTu`):**
   - Đã chốt 100% cấu trúc 12 cột (`A:L`) của **`NhapKho`** và **`XuatKho`** từ 2 file CSV mẫu; chỉ còn đối chiếu tên/vị trí cột thực tế của sheet **`TongHop` (`A:K`)** nếu khác khung chuẩn ở Mục 4.1.
   - Đối chiếu tên cột khóa, tên cột `Loại vật tư` (cột `K`) và số dòng thực tế của sheet **`DM_VatTu`**, đồng thời đối chiếu tỷ lệ mã vật tư của `TongHop` có khớp trong `DM_VatTu` (mã không khớp hiển thị `-`).
3. **Hoàn thiện nguồn mở rộng của Màn hình 2 (`XNT_KHOLE` & `nhap_su_dung_kho_le`):**
   - Xác nhận file CSV mẫu / vị trí cột cụ thể của `Ngày tháng`, `Khoa/Phòng`, `Ma_DMC` trong sheet `nhap_su_dung_kho_le` (đã chốt cột `D` = `ID VT` nối với cột `A` của `XNT_KHOLE`; cột `H` = Xuất; cột `I` = Hoàn; cột `K` = `Giá trị sử dụng`; cột `P` = `Ghi chú` chứa `Da liễu / RHM / TMH / Tủ trực`).
   - Bổ sung file nguồn cho bộ lọc ngày tháng (nếu có thêm nguồn ngoài `nhap_su_dung_kho_le`).
4. **Hoàn thiện cột 7 (`Cảnh báo hết thầu`) của Màn hình 4:**
   - Cung cấp file/sheet nguồn chứa số lượng dùng để cảnh báo, khóa map (`Mã`), và công thức/ngưỡng kích hoạt cảnh báo.
   - Xác nhận thêm cấu trúc cột thực tế (header dòng nào, thứ tự cột) của sheet `Ban nhap thong tin VTTH`.
