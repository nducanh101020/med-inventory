# Spec: Theo Dõi Hóa Chất Xét Nghiệm (`hcxn-tenders`)

## 1. Mục tiêu
Bổ sung phân hệ **Hóa chất xét nghiệm (HCXN)** thuộc nhóm **Thầu & Tiếp Liệu**, đọc từ Google Spreadsheet riêng (`Quan ly xuat nhap- HC - 2026`), tổ chức điều hướng dạng sub-menu trên Sidebar và tái sử dụng quy trình theo dõi tiến độ + đề xuất gọi hàng + xuất Excel (có cột `Tên thương mại` và cột trống `Lot / Date`).

## 2. Nguồn dữ liệu & Quy tắc Parse (`med-api`)

### 2.1. Cấu hình nguồn (`chemicalTenders`)
- Thêm nhánh cấu hình `chemicalTenders` vào `SheetConfig`, `SettingsController`, `AuthService` (`/auth/me` permissions) và trang `/settings`:
  - `spreadsheetId`: ID của file `Quan ly xuat nhap- HC - 2026` (cho phép chưa cấu hình → trả `NOT_CONFIGURED` / `PERMISSION_DENIED` giống 3 phân hệ kia).
  - `contractsRange`: mặc định `'Thông tin gói thầu!A1:T'`.
  - `itemsRange`: mặc định `'Ban nhap thong tin HCXN!A1:U'`.

### 2.2. Sheet 1: `Thông tin gói thầu` (HCXN)
- **Đặc thù thực tế từ CSV:**
  - Có 8 dòng hợp đồng theo gói máy xét nghiệm, nhưng **3 dòng cuối (6–8) có thể bị bỏ trống `STT`**.
  - **Không có cột `Phần` (`partCode`)**; cột giá trị hợp đồng tên là **`Giá trị hợp đồng`** (cột N).
  - Tên `Đơn vị cung cấp` có thể chứa ký tự xuống dòng `\n`; `Mã Số Thuế` có thể mất số `0` đầu; các ô nghiệm thu / còn lại có thể là `#N/A` hoặc `#VALUE!`.
- **Quy tắc parse:**
  - Giữ các dòng có `Các phần trúng thầu` (`partTitle`) và `Đơn vị cung cấp` (`supplier`) không rỗng; nếu `STT` trống hoặc không phải số dương thì tự đánh số tiếp nối (`index` tăng dần).
  - Trim xuống dòng/khoảng trắng thừa trên mọi chuỗi; pad `0` đầu cho `taxId` đủ 10 chữ số; chuyển `#N/A` / `#VALUE!` về `null`.
  - `partCode` để chuỗi rỗng `''` (card hợp đồng trên UI lọc bảng theo `supplier`).

### 2.3. Sheet 2: `Ban nhap thong tin HCXN`
- **Đặc thù thực tế từ CSV:**
  - Dòng 1 (`grid[0]`): metadata phụ; **Dòng 2 (`grid[1]`)**: Header chính; Dòng 3–4: ngày & mã nhóm đặt hàng; Dòng 5 (`grid[4]`): dòng tổng cộng; **Dòng 6 (`grid[5]`)**: dữ liệu hóa chất đầu tiên.
- **Ánh xạ cột (`header` ở dòng 2 + fallback index):**
  - Col A (`0`): `supplier` (`Đơn vị cung cấp`)
  - Col B (`1`): `contractNumber` (`Số hợp đồng`)
  - Col C (`2`): `partCode` *(header trống — giá trị `XN26`, `CA26`, `BA26`, `SP26`, `AS26`...)*
  - Col D (`3`): `code` (`Mã`)
  - Col E (`4`): `description` (`Danh mục`)
  - Col F (`5`): `tradeName` (`Tên thương mại`)
  - Col G (`6`): `unit` (`Đơn vị tính`)
  - Col H (`7`): `unitPriceVnd` (`Đơn giá`)
  - Col I (`8`): `awardedQty` (`Số lượng trúng thầu`)
  - Col K (`10`): `calledQty` (`Số lượng gọi trong thầu`)
  - Col L (`11`): `extraOptionQty` (`Tùy chọn mua thêm 30%`)
  - Col Q (`16`): `executedQty` (`Số lượng đã thực hiện`)
  - Col S (`18`): `remainingQty` (`Còn lại`)
  - Col U (`20`): `executedPercent` (`% đã sử dụng`)
- Bỏ qua dòng có `code` rỗng hoặc `code === 'Mã'`.

### 2.4. Endpoint API
- `GET /api/v1/tenders/chemicals` (hỗ trợ `?refresh=true`, cache Edge KV + auth guard + permission check trên `chemicalTenders`).
- Trả về cùng cấu trúc `TendersResponse` (mở rộng `TenderItem` với `tradeName?: string`).

## 3. Giao diện & Điều hướng (`med-ui`)

### 3.1. Sidebar Sub-menu Navigation (`AppSidebar` + `NavMain`)
- Mục **Thầu & Tiếp Liệu** hiển thị dạng nhóm có `SidebarMenuSub` mở sẵn:
  - **`Vật tư tiêu hao (VTTH)`** → `/tenders`
  - **`Hóa chất xét nghiệm (HCXN)`** → `/tenders/chemicals`
- Giữ biểu tượng khóa (`LockIcon`) theo quyền từng phân hệ (`permissions.tenders` và `permissions.chemicalTenders`).

### 3.2. Màn hình `/tenders/chemicals`
- **3 KPI Cards + 2 Biểu đồ (`TendersCharts`):** Tổng số Hợp đồng/Phần, Tổng giá trị hợp đồng, Tổng danh mục Hóa chất XN.
- **Grid Hợp đồng:** Hiển thị từng gói máy xét nghiệm; bấm vào card sẽ lọc bảng hóa chất theo **`Đơn vị cung cấp`** (`supplier`) tương ứng.
- **Bảng chi tiết:** Giữ đủ 11 cột của `VTTH` + **tách riêng 1 cột `Tên thương mại`** cạnh `Danh mục & Đơn vị cung cấp` (badge `Lỗi / thiếu số liệu` gắn ở `Còn lại thầu`).
- **Bộ lọc & Checklist đề xuất gọi hàng:** Tìm kiếm cả `Tên thương mại`, lọc theo `Phần` (`XN26`, `CA26`...), `Đơn vị cung cấp`, `% đã sử dụng`, checkbox chọn hàng + nhập `SL đề xuất` (clamp ≤ `remainingQty`).
- **3 chế độ Xuất Excel (`.xlsx`):**
  1. `Xuất Đề xuất gọi hàng`: có thêm cột **`Tên thương mại`** và cột trống **`Lot / Date`**.
  2. `Xuất Excel (đầy đủ)`: có thêm cột **`Tên thương mại`** và cột trống **`Lot / Date`**.
  3. `Xuất rút gọn danh mục`: `STT`, `Mã`, `Đơn vị tính`, `Danh mục`, `Tên thương mại`, `Đơn vị cung cấp`.

### 3.3. Cấu hình & Dashboard
- `/settings`: Thêm tab thứ 4 **Hóa chất XN (HCXN)** cho phép chỉnh Spreadsheet ID, `Thông tin gói thầu` range, `Ban nhap thong tin HCXN` range.
- `/dashboard`: Thêm thẻ quyền truy cập & chỉ số tóm tắt cho **Hóa chất XN (HCXN)**.
