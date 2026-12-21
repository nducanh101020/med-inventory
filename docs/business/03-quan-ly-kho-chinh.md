# Màn Hình 3: Quản Lý Kho Chính (`/main-warehouse`)

> **Nguồn Google Sheet:** `The_kho_dien_tu_CSDL` (`TongHop`, `NhapKho`, `XuatKho`, `DM_VatTu`) · **Spec mở rộng:** [`.scratch/main-warehouse-category/spec.md`](../../.scratch/main-warehouse-category/spec.md) · **Thuật ngữ:** [`GLOSSARY.md`](../../GLOSSARY.md)

---

## 1. Nguồn Dữ Liệu Đầu Vào

Dữ liệu của Màn hình 3 hiển thị trên **1 bảng chính duy nhất** từ sheet **`TongHop` (`A:K`)**, kết hợp **3 sheet liên kết theo khóa `Mã VT`**:

1. **Sheet chính: `TongHop` (vùng cột `A:K` — 11 cột)** *(trong Google Spreadsheet `The_kho_dien_tu_CSDL`)*
   - **Tài liệu tham chiếu quy chuẩn dữ liệu:** File `The_kho_dien_tu_CSDL - Báo Cáo Quý.csv` *(Báo cáo kiểm kê tồn kho vật tư y tế tại thời điểm `30/09/2026`, bộ phận Kho Vật tư - Thiết bị y tế)* — không hiển thị thành tab kiểm kê riêng, mà dùng làm mẫu chuẩn hóa cho `Mã VT`, `Tên VT`, `Số Lô`, `Hạn Dùng`, số lượng tồn.
   - **Cột `B` (`Tên VT` / Tên vật tư - hóa chất):** Là cột kích hoạt **Drill-down** — khi bấm vào từng tên vật tư - hóa chất ở cột `B`, mở cửa sổ chi tiết thể hiện rõ ràng cả **lịch sử nhập kho (`NhapKho`)** và **lịch sử xuất kho (`XuatKho`)**.
   - **Khung 11 cột chuẩn (`A:K`) của sheet `TongHop`:**

| Cột | Tên cột (khung chuẩn) | Kiểu dữ liệu & Định dạng | Ghi chú nghiệp vụ |
| :-: | :--- | :--- | :--- |
| **A** | `Mã VT` | Chuỗi (`string`), căn trái | **Khóa liên kết** sang `NhapKho`, `XuatKho` và `DM_VatTu`; giữ dạng chuỗi (có cả `QUA002`, `BOM047` lẫn `281`, `285`) |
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
   - Cung cấp giá trị **`Loại vật tư`** cho từng mã vật tư trên bảng chính `TongHop`, nối vào bằng **khóa mã vật tư** (`DM_VatTu` ↔ `TongHop!A`), chuẩn hóa `.trim().toUpperCase()` khi đối chiếu.
   - Vì nằm **cùng file** với `TongHop`/`NhapKho`/`XuatKho` nên đọc chung **1 lần `batchGet`** (4 range) — không phát sinh truy cập chéo file kho lẻ, không phụ thuộc quyền đọc file `Quan_ly_su_dung_Vat_tu_Hoa_chat_Benh_Vien_12_10`.
   - **Hiển thị:** cột `Loại vật tư` đặt **ngay sau `ĐVT`** (đồng bộ vị trí tương đối với Màn hình 2 — Kho Lẻ), trước khối cột số liệu tồn kho.
   - **Quy tắc ánh xạ (đã chốt 12/2026):** tên tab `DM_VatTu`, cột `K` = `Loại vật tư`; **mã vật tư trùng khớp với `TongHop!A`** nên join được. Trùng mã → lấy **dòng đầu tiên**; mã không có trong `DM_VatTu` → hiển thị `-` (không fallback sang `XuatKho!F`).
   - **Đồng bộ 2 bản sao danh mục:** `DM_VatTu` tồn tại ở cả file kho lẻ (bản gốc) và file kho chính (bản sao đã thêm cột `K`). Màn hình Kho Chính **chỉ dùng bản trong file kho chính**; việc cập nhật bản sao khi danh mục gốc thay đổi là **thao tác thủ công của bệnh viện** — không có cơ chế tự đồng bộ.
   - **Cấu hình:** range của tab này là **1 slot cấu hình được** trong `/settings` (cùng cơ chế với `TongHop`/`NhapKho`/`XuatKho`), không hardcode.

---

## 2. Quy Tắc Làm Sạch & Chuẩn Hóa Dữ Liệu Kho Chính

Qua kiểm tra mẫu thực tế từ `The_kho_dien_tu_CSDL - Báo Cáo Quý.csv`, bộ đọc `TongHop` (`A:K`), `NhapKho` và `XuatKho` áp dụng các quy tắc sau:

1. **Nhận diện dòng dữ liệu & làm sạch header:** Trim khoảng trắng ở tên cột (trong `NhapKho.csv`, các cột `I`, `J`, `K` có khoảng trắng hai đầu: `" Số lượng "`, `" Đơn giá "`, `" Thành tiền "`). Bỏ qua dòng tiêu đề báo cáo phía trên (tương tự dòng 1–5 của `Báo Cáo Quý`), dòng trống và các dòng cuối bảng chỉ chứa khoảng trắng ở các cột số (`"  "`).
2. **Chuẩn hóa khóa liên kết `Mã VT` / `ID vật tư` / `ID VT`:**
   - **Bắt buộc chuẩn hóa `.trim().toUpperCase()`** khi đối chiếu giữa `TongHop!A` (`Mã VT`), `NhapKho!E` (`ID vật tư`), `XuatKho!D` (`ID VT`) và `DM_VatTu`, vì thực tế `XuatKho.csv` có nhiều mã viết thường (`ure019`, `ban057`, `sul008`) trong khi `NhapKho.csv` viết hoa (`URE019`). Giữ nguyên dấu tiếng Việt/ký tự đặc biệt như mã `BỘ 001` trong `NhapKho.csv`.
   - **Bảo toàn từng dòng `Mã VT` + `Số Lô` trên bảng chính:** Dữ liệu thực tế có nhiều `Mã VT` khác nhau nhưng trùng `Tên VT` (VD: `Bơm tiêm MPV sử dụng một lần 50ml` có 3 mã `BOM020`, `BOM032`, `BOM036`; `Bơm tiêm MPV sử dụng một lần 5ml` có `BOM040`, `BOM049`). Giữ nguyên từng dòng chi tiết theo `Mã VT` + `Số Lô` (+ `rowIndex`), không gộp theo tên.
3. **Chuẩn hóa số lượng & số tiền:** Trim khoảng trắng bao quanh số (VD: `"  1.300 "`, `"  16.800.000 "` trong `NhapKho`/`XuatKho`), parse chuỗi có dấu chấm ngăn cách hàng nghìn (VD: `1.252`, `15.021`, `52.300`) về kiểu số khi tính toán, và **khi hiển thị luôn định dạng ngăn cách hàng nghìn bởi dấu chấm (`.`)** theo chuẩn Việt Nam (cho cả số lượng và tiền).
4. **Chuẩn hóa `Hạn sử dụng` (`DD/MM/YYYY`) từ `TongHop` và `NhapKho!H`:**
   - Parse ngày theo định dạng Việt Nam `DD/MM/YYYY` (tránh nhầm tháng/ngày theo chuẩn Mỹ `MM/DD/YYYY`).
   - Các ô để trống hoặc có năm `>= 2050` (VD: `31/12/2050` ở `Giấy in nhiệt 5,5 cm` dòng 31–32 `NhapKho.csv` và `Bộ đổi nguồn`, `Bóng đèn hồng ngoại`, `Canuy` trong `Báo Cáo Quý.csv`) được đánh dấu là **không áp dụng hạn dùng thông thường**, không tính vào cảnh báo cận date.

---

## 3. Nghiệp Vụ Cảnh Báo Date (Từ `NhapKho!H`), Cảnh Báo Tồn Kho & Drill-Down `NhapKho` / `XuatKho`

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

## 4. Bộ Lọc, Tìm Kiếm, KPI & Xuất Excel Của Màn Hình 3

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

## 5. Điểm Mở Rộng Cần Đối Chiếu Thêm (Nếu Cập Nhật Sheet)

- Đã chốt 100% cấu trúc 12 cột (`A:L`) của **`NhapKho`** và **`XuatKho`** từ 2 file CSV mẫu; chỉ còn đối chiếu tên/vị trí cột thực tế của sheet **`TongHop` (`A:K`)** nếu khác khung chuẩn ở Mục 1.
- Đối chiếu tên cột khóa, tên cột `Loại vật tư` (cột `K`) và số dòng thực tế của sheet **`DM_VatTu`**, đồng thời đối chiếu tỷ lệ mã vật tư của `TongHop` có khớp trong `DM_VatTu` (mã không khớp hiển thị `-`).
