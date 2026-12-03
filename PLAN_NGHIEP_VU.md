# Kế Hoạch & Đặc Tả Nghiệp Vụ — Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard)

> **Trạng thái tài liệu:** Đã chốt đặc tả chi tiết cho **Màn hình 2 (Quản Lý Kho Lẻ)** và **Màn hình 4 (Theo Dõi Thầu & Tiếp Liệu)**. Các màn hình 1, 3 và các nguồn liên kết mở rộng được giữ khung cấu trúc để bổ sung chi tiết ở các bước tiếp theo.  
> **Phạm vi hiện tại:** Đặc tả nghiệp vụ, cấu trúc dữ liệu nguồn từ Google Sheets, quy tắc chuẩn hóa/hiển thị và xuất Excel (chưa chốt tech stack triển khai).

---

## 1. Tổng Quan 4 Màn Hình Chính

| STT | Tên màn hình | Mục tiêu nghiệp vụ | Trạng thái đặc tả |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard Tổng Quan** | Tổng hợp KPI tồn kho, biến động giá trị theo thời gian, cảnh báo tổng hợp | *Chờ bổ sung* |
| 2 | **Quản Lý Kho Lẻ (Xuất – Nhập – Tồn)** | Đọc cột `A:Y` sheet `XNT_KHOLE` nối khóa `ID VT` (`A` ↔ `D`) với `nhap_su_dung_kho_le` (cột `H`, `I`, `K`, `P`) | **Đã chốt chi tiết (Mục 3)** |
| 3 | **Báo Cáo So Sánh Sử Dụng Khoa Phòng** | So sánh giá trị sử dụng, tỷ trọng, xu hướng tiêu hao giữa các Khoa Phòng | *Chờ bổ sung* |
| 4 | **Theo Dõi Thầu & Tiếp Liệu** | Theo dõi thông tin gói thầu, tiến độ thực hiện VTTH, cảnh báo hết thầu & xuất danh mục Excel | **Đã chốt chi tiết (Mục 2)** |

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

## 4. Khung Chờ Bổ Sung Cho Các Phần Tiếp Theo

Để hoàn thiện toàn bộ hệ thống 4 màn hình, các thông tin cần bổ sung tiếp gồm:

1. **Hoàn thiện cột 7 (`Cảnh báo hết thầu`) của Màn hình 4:**
   - Cung cấp file/sheet nguồn chứa số lượng dùng để cảnh báo, khóa map (`Mã`), và công thức/ngưỡng kích hoạt cảnh báo (VD: so sánh `Còn lại thầu` với tồn kho / lượng dự trù / số lượng đã đặt).
   - Xác nhận thêm cấu trúc cột thực tế (header dòng nào, thứ tự cột) của sheet `Ban nhap thong tin VTTH` nếu có ký tự xuống dòng hoặc merge cell.
2. **Hoàn thiện nguồn mở rộng của Màn hình 2 (`XNT_KHOLE` & `nhap_su_dung_kho_le`):**
   - Xác nhận file CSV mẫu / vị trí cột cụ thể của `Ngày tháng`, `Khoa/Phòng`, `Ma_DMC` trong sheet `nhap_su_dung_kho_le` (đã chốt cột `D` = `ID VT` nối với cột `A` của `XNT_KHOLE`; cột `H` = Xuất; cột `I` = Hoàn; cột `K` = `Giá trị sử dụng`; cột `P` = `Ghi chú` chứa `Da liễu / RHM / TMH / Tủ trực`).
   - Bổ sung file nguồn cho bộ lọc ngày tháng (nếu có thêm nguồn ngoài `nhap_su_dung_kho_le`).
3. **Màn hình 1 — Dashboard Tổng Quan:** Danh sách thẻ KPI và biểu đồ tổng hợp.
4. **Màn hình 3 — Báo Cáo So Sánh Sử Dụng Khoa Phòng:** Tiêu chí xếp hạng, biểu đồ so sánh giá trị sử dụng theo thời gian / nhóm hàng / khoa phòng (sử dụng `Ma_DMC` từ `TONG_HOP_DMC_KHOA` kết hợp `nhap_su_dung_kho_le`).
