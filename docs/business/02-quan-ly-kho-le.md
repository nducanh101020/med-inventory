# Màn Hình 2: Quản Lý Kho Lẻ (`/retail-warehouse`)

> **Nguồn Google Sheet:** `Quan_ly_su_dung_Vat_tu_Hoa_chat_Benh_Vien_12_10` (`XNT_KHOLE` & `nhap_su_dung_kho_le`) · **Thuật ngữ:** [`GLOSSARY.md`](../../GLOSSARY.md)

---

## 1. Nguồn Dữ Liệu Đầu Vào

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

## 2. Quy Tắc Làm Sạch & Chuẩn Hóa Dữ Liệu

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

## 3. Cấu Trúc Hiển Thị 2 Lớp: Bảng Chính & Chi Tiết Lịch Sử / 18 Khoa Phòng

Để màn hình gọn, dễ thao tác (tránh phải kéo ngang 25 cột trên bảng chính), Màn hình 2 chia thành **2 lớp hiển thị**:

### Lớp 1: Bảng chính (hiển thị mặc định)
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

### Lớp 2: Cửa sổ chi tiết khi bấm vào từng Tên vật tư / hóa chất (Drill-down Drawer / Modal)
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

## 4. Bộ Lọc, Tìm Kiếm & Xuất Excel Của Màn Hình 2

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

## 5. Điểm Mở Rộng Cần Đối Chiếu Thêm (Nếu Cập Nhật Sheet)

- Xác nhận file CSV mẫu / vị trí cột cụ thể của `Ngày tháng`, `Khoa/Phòng`, `Ma_DMC` trong sheet `nhap_su_dung_kho_le` (đã chốt cột `D` = `ID VT` nối với cột `A` của `XNT_KHOLE`; cột `H` = Xuất; cột `I` = Hoàn; cột `K` = `Giá trị sử dụng`; cột `P` = `Ghi chú` chứa `Da liễu / RHM / TMH / Tủ trực`).
- Bổ sung file nguồn cho bộ lọc ngày tháng (nếu có thêm nguồn ngoài `nhap_su_dung_kho_le`).
