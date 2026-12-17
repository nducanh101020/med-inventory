# Specification: Dashboard Tổng Quan Toàn Bệnh Viện (`dashboard-overview`)

**Status:** ready-for-agent
**Target Area:** `med-api` (module `dashboard` + module `settings`) & `med-ui` (màn hình `/dashboard`)
**References:** `GLOSSARY.md` (Kho Chính, Kho Lẻ, ID VT, Mã VT, Loại vật tư), `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`

---

## Problem Statement

Màn hình **Dashboard Tổng Quan** (`/dashboard`) trước đây chỉ đọc thụ động cache trên trình duyệt của 4 phân hệ (`main-warehouse`, `retail-warehouse`, `tenders`, `chemical-tenders`) và hiển thị 1 biểu đồ so sánh tổng quy mô 5 cột. Khi người dùng mới đăng nhập vào `/dashboard` mà chưa mở các phân hệ khác, mọi KPI và biểu đồ đều hiển thị `—` hoặc `0`.

Đồng thời, lãnh đạo và quản lý kho bệnh viện cần nhìn thấy **thực trạng sử dụng vật tư, hóa chất toàn bệnh viện** bằng các biểu đồ so sánh có **số liệu cụ thể** từ sheet tổng hợp **`BAO_CAO_TOAN_VIEN`** (thuộc spreadsheet **Kho Lẻ**) kết hợp với dữ liệu phát sinh theo ngày/khoa phòng từ **`XuatKho`** (**Kho Chính**) và **`nhap_su_dung kho le`** (**Kho Lẻ**):

1. Các mặt hàng tiêu thụ cao nhất toàn viện đang ở mức tồn kho nào (có mã nào đã về `0` hay không).
2. Top tiêu thụ của **Kho Lẻ** và top mặt hàng chiếm nhiều vốn tồn kho nhất toàn viện là những mã nào.
3. Trong toàn bộ danh mục, bao nhiêu mã đang luân chuyển bình thường, bao nhiêu mã đang dùng nhưng cạn tồn (`= 0`), bao nhiêu mã tồn đóng băng (`tồn > 0` nhưng `sử dụng = 0`), và có bao nhiêu mã lệch cân đối sổ sách.
4. Khoa/Phòng nào tiêu thụ nhiều nhất khi gộp cả xuất thẳng từ **Kho Chính** lẫn cấp phát từ **Kho Lẻ** (không cộng trùng phần luân chuyển nội bộ `Kho Chính → Kho lẻ`), và xu hướng sử dụng theo ngày biến động ra sao.
5. Đối chiếu trực diện **Kho Chính** vs **Kho Lẻ** và **Hóa chất** vs **Vật tư** vs **Vật tư y dụng cụ khác** qua các giai đoạn Tồn đầu · Nhập · Sử dụng · Tồn cuối (đặt ở cuối trang theo ưu tiên đọc thực tế).

---

## Solution

Xây dựng module backend `dashboard` (`GET /api/v1/dashboard`) và bộ **6 biểu đồ so sánh toàn viện** trên `/dashboard`:

- **Nguồn dữ liệu:**
  1. Sheet **`BAO_CAO_TOAN_VIEN`** (dải `A1:AA` mặc định trong spreadsheet **Kho Lẻ**) cung cấp toàn bộ bức tranh xuất–nhập–tồn kỳ báo cáo theo từng `ID VT` và `Loại vật tư`.
  2. Sheet **`nhap_su_dung kho le`** (spreadsheet **Kho Lẻ**) và sheet **`XuatKho`** (spreadsheet **Kho Chính**, loại trừ các dòng xuất nội bộ sang `Kho lẻ`) cung cấp dữ liệu so sánh theo Khoa/Phòng và xu hướng theo ngày, hỗ trợ lọc `Từ ngày – Đến ngày`.
- **Thứ tự hiển thị 6 biểu đồ trên `/dashboard`** *(đã chốt đưa 2 biểu đồ so sánh Kho & Nhóm hàng xuống dưới cùng)*:
  1. **Top 10 vật tư / hóa chất sử dụng cao nhất toàn viện vs Tồn cuối** (kèm nhãn cảnh báo `Tồn: 0 đ` và huy hiệu số mã lệch cân đối).
  2. **Top 5 tiêu thụ Kho Lẻ lớn nhất & Top 5 tồn kho cuối kỳ lớn nhất toàn viện**.
  3. **Cơ cấu trạng thái vận động danh mục** (4 phân khúc: đang luân chuyển có tồn, đang dùng nhưng hết tồn, tồn đóng băng, không phát sinh).
  4. **So sánh chi phí sử dụng theo Khoa/Phòng (Kho Chính + Kho Lẻ) & Xu hướng giá trị sử dụng theo ngày**.
  5. *(Dưới cùng 1)* **So sánh Kho Chính vs Kho Lẻ** (`Tồn đầu kỳ`, `Nhập / Chuyển`, `Xuất sử dụng KP`, `Tồn cuối kỳ`, tách riêng luân chuyển nội bộ `KC → KL`).
  6. *(Dưới cùng 2)* **So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng** (`Hóa chất`, `Vật tư`, `Vật tư y dụng cụ khác`).
- **Bảo toàn hành vi đăng nhập ban đầu:** Khi `/dashboard` mới mount lần đầu chỉ gọi `/auth/me` (không tự ý bắn hàng loạt request đọc Google Sheets). Người dùng bấm **`Tải biểu đồ toàn viện`** (hoặc **`Làm mới biểu đồ`**) để tải và cache theo từng phiên người dùng.

---

## User Stories

1. As a lãnh đạo/quản lý kho, I want mở màn hình `/dashboard` mà vẫn giữ cơ chế chỉ kiểm tra `/auth/me` khi mới đăng nhập, so that hệ thống không gọi Google Sheets ồ ạt ngoài ý muốn.
2. As a lãnh đạo/quản lý kho, I want bấm nút **Tải biểu đồ toàn viện** (hoặc **Làm mới biểu đồ**) để nạp số liệu trực tiếp từ `BAO_CAO_TOAN_VIEN`, `XuatKho` và `nhap_su_dung kho le`, so that tôi xem được số liệu mà không cần mở từng màn hình con trước đó.
3. As a quản lý kho, I want nhìn thấy **kỳ báo cáo** (`Từ ngày – Đến ngày` đọc từ đầu sheet `BAO_CAO_TOAN_VIEN`) và 4 thẻ tóm tắt (`Tồn đầu kỳ`, `Nhập mới từ Công ty`, `Tổng sử dụng toàn viện`, `Tồn cuối kỳ`) tách rõ phần Kho Chính và Kho Lẻ, so that nắm được bức tranh tổng thể ngay đầu trang.
4. As a quản lý kho, I want xem biểu đồ **Top 10 vật tư / hóa chất sử dụng cao nhất toàn viện vs Tồn cuối** kèm số tiền VNĐ, tỷ trọng `%` và nhãn đỏ **`Tồn: 0 đ`** cho mã đã cạn tồn, so that phát hiện ngay các mặt hàng tiêu thụ mạnh đang hết hàng.
5. As a quản lý kho, I want thấy cảnh báo số lượng mã **lệch cân đối** (`Tồn đầu + Nhập − Xuất ≠ Tồn cuối`), so that biết được các mã đang xuất vượt tồn sổ sách và bị kẹp tồn về `0`.
6. As a quản lý Kho Lẻ, I want xem biểu đồ **Top 5 tiêu thụ Kho Lẻ lớn nhất** với giá trị VNĐ và tỷ trọng `%` trên tổng xuất Kho Lẻ, so that kiểm soát các mặt hàng tiêu hao nhanh nhất ở Kho Lẻ.
7. As a quản lý kho, I want xem biểu đồ **Top 5 tồn kho cuối kỳ lớn nhất toàn viện** kèm đối chiếu giá trị sử dụng trong kỳ của từng mã, so that nhận ra các mặt hàng tồn vốn lớn nhưng không luân chuyển (tồn đọng).
8. As a quản lý kho, I want xem biểu đồ **Cơ cấu trạng thái vận động danh mục** chia thành 4 nhóm rõ ràng (`Đang luân chuyển có tồn`, `Đang dùng nhưng đã hết tồn (= 0)`, `Tồn đóng băng`, `Không phát sinh`) kèm số mã, `%` số mã, giá trị sử dụng và giá trị tồn cuối, so that đánh giá sức khỏe toàn danh mục.
9. As a quản lý kho, I want xem biểu đồ **So sánh chi phí sử dụng theo Khoa/Phòng** gộp cả **Kho Chính** (`XuatKho`) và **Kho Lẻ** (`nhap_su_dung kho le`) dạng cột chồng, đồng thời **loại trừ** các phiếu `XuatKho` xuất nội bộ cho `Kho lẻ tây y` / `Kho lẻ nội trú`, so that không bị cộng trùng chi phí luân chuyển nội bộ.
10. As a quản lý kho, I want tên khoa/phòng giữa `XuatKho` (ví dụ `Sản`, `Lão khoa`, `Nhi`) và `nhap_su_dung kho le` (ví dụ `Khoa Sản`, `Khoa Lão khoa`, `Khoa Nhi`) được chuẩn hóa gộp thành một thanh chung, so that số liệu mỗi khoa không bị tách thành 2 cột rời rạc.
11. As a quản lý kho, I want xem **Xu hướng giá trị sử dụng toàn viện theo ngày** và lọc được theo khoảng **`Từ ngày – Đến ngày`**, so that theo dõi biến động tiêu thụ theo từng đợt cấp phát.
12. As a quản lý kho, I want 2 biểu đồ so sánh tổng hợp (**Kho Chính vs Kho Lẻ** theo 4 giai đoạn và **Nhập · Sử dụng · Tồn cuối theo Nhóm hàng**) được đặt ở **dưới cùng** phần biểu đồ, kèm số liệu VNĐ và `%` chi tiết, so that ưu tiên các biểu đồ cảnh báo hành động ở phía trên mà vẫn đối chiếu được cơ cấu tổng thể ở cuối trang.
13. As a quản lý kho chỉ được cấp quyền xem 1 trong 2 file Google Sheet (chỉ Kho Lẻ hoặc chỉ Kho Chính), I want màn hình `/dashboard` vẫn hiển thị phần dữ liệu có quyền và thông báo trạng thái rõ ở nguồn còn lại (suy giảm an toàn, không sập trang), so that vẫn sử dụng được dữ liệu mình được phép xem.
14. As a quản trị viên, I want cấu hình KV hiện tại của bệnh viện không bị lỗi validate khi bổ sung range mặc định `BAO_CAO_TOAN_VIEN!A1:AA`, so that không cần cấu hình lại toàn bộ `/settings` sau khi nâng cấp.

---

## Implementation Decisions

### 1. Seam & Ranh giới Module

- **Backend Endpoint:** `GET /api/v1/dashboard` nhận query `from`, `to` (`YYYY-MM-DD` hoặc `DD/MM/YYYY`), `refresh` (`boolean`).
- **Tái sử dụng parser hiện có:** Phần chi tiết theo Khoa/Phòng và Ngày gọi lại parser đã kiểm chứng của `XuatKho` và `nhap_su_dung kho le`; bổ sung parser thuần cho `BAO_CAO_TOAN_VIEN`.
- **Suy giảm an toàn (Graceful Degradation):** Đọc song song snapshot từ spreadsheet **Kho Lẻ** (`BAO_CAO_TOAN_VIEN` + `nhap_su_dung kho le`) và spreadsheet **Kho Chính** (`XuatKho`). Nếu một nguồn `NOT_CONFIGURED` hoặc `PERMISSION_DENIED`, API vẫn trả `200 OK` kèm trạng thái từng nguồn (`OK` / `PERMISSION_DENIED` / `NOT_CONFIGURED`); chỉ `UNAUTHENTICATED` mới ném `401` để buộc đăng nhập lại.
- **Cache theo người dùng:** Cache riêng mỗi user với prefix `dashboard:retail:...` và `dashboard:main:...`, hỗ trợ `?refresh=true` để ép đọc lại.

### 2. Quy tắc Parse & Làm sạch `BAO_CAO_TOAN_VIEN`

- **Dò header & kỳ báo cáo:** Quét các dòng đầu tìm dòng tiêu đề kỳ (`Từ ngày:` / `Đến ngày:`) và dòng header có cột đầu `ID VT`.
- **Loại bỏ dòng tổng hợp:** Bỏ qua dòng tổng ở đầu bảng (`TỔNG CỘNG TOÀN VIỆN` nằm trước header) và dòng tổng cuối bảng (`TỔNG CỘNG TOÀN BỆNH VIỆN` hoặc mọi dòng có cột đầu bắt đầu bằng `TỔNG CỘNG`, không phân biệt dấu), cùng các dòng trống toàn khoảng trắng.
- **Chuẩn hóa số Việt Nam:** Hỗ trợ số có dấu chấm ngăn cách hàng nghìn, dấu phẩy thập phân (VD `1.761.389.708,6`), khoảng trắng bao quanh, và chuỗi gạch ngang (`  -   ` → `0`).
- **Kiểm tra lệch cân đối:** Trên từng mặt hàng, đối chiếu `Đầu + Nhập − Chuyển − Xuất KP` với `Tồn cuối` ở cả Kho Chính và Kho Lẻ (ngưỡng sai lệch `> 0.01`); đếm vào `balanceAnomalyCount`.
- **Phân loại 4 nhóm vận động:**
  - `ACTIVE_WITH_STOCK`: `totalUsageVnd > 0` và `closeTotalVnd > 0`
  - `ACTIVE_ZERO_STOCK`: `totalUsageVnd > 0` (hoặc có đầu/nhập nhưng về `0`) và `closeTotalVnd <= 0`
  - `DORMANT_WITH_STOCK`: `totalUsageVnd === 0` và `closeTotalVnd > 0`
  - `INACTIVE_ZERO_ALL`: đầu kỳ, nhập, xuất và cuối kỳ đều bằng `0`

### 3. Quy tắc Gộp Khoa/Phòng & Xu hướng Ngày

- **Loại trừ luân chuyển nội bộ:** Các dòng `XuatKho` có `Khoa phòng` bắt đầu bằng `Kho lẻ` (VD `Kho lẻ tây y`, `Kho lẻ nội trú`) bị loại khỏi thống kê tiêu thụ toàn viện để không cộng đúp với `nhap_su_dung kho le`.
- **Chuẩn hóa tên Khoa/Phòng:** Map các tên rút gọn ở `XuatKho` (`Sản`, `Nhi`, `Lão khoa`, `Châm cứu`, `Ngũ Quan`, `Gây mê hồi sức`, `Hồi sức chống độc`, `Phục hồi chức năng`, `Phòng khám A`) về tên chuẩn khớp với `Kho Lẻ` (`Khoa Sản`, `Khoa Nhi`, ...).

### 4. Tương thích ngược Cấu hình Sheet

- Bổ sung hằng số range mặc định `BAO_CAO_TOAN_VIEN!A1:AA` và resolve mặc định trong tầng settings.
- Trường `hospitalReportRange` trong schema lưu trữ KV và schema cập nhật là **tuỳ chọn**, đảm bảo cấu hình đã lưu từ trước vẫn đọc hợp lệ và các form `/settings` hiện có không bị gãy kiểm thử.

### 5. Giao diện `/dashboard` & Thứ tự 6 Biểu đồ

- Giữ nguyên 4 thẻ KPI đầu trang (`Tồn kho chính`, `Tiêu thụ Kho Lẻ`, `Tổng giá trị Gói thầu`, `Gói thầu Hóa chất XN`), fallback giá trị `Tồn kho chính` và `Tiêu thụ Kho Lẻ` sang số liệu `BAO_CAO_TOAN_VIEN` khi người dùng đã tải báo cáo tổng quan mà chưa mở tab Kho Chính / Kho Lẻ.
- Giữ nguyên nút `Kiểm tra lại quyền` (`/auth/me?refresh=true`); thêm nút riêng `Tải biểu đồ toàn viện` / `Làm mới biểu đồ` cùng bộ lọc `Từ ngày` – `Đến ngày` và cảnh báo khi `Từ ngày > Đến ngày`.
- Toàn bộ 6 biểu đồ dùng Recharts qua `ChartContainer` với màu semantic (`--chart-1..4`, `--status-critical`) và hiển thị số liệu VNĐ (ngăn cách dấu chấm `.`) + `%` trực tiếp bên cạnh/dưới biểu đồ để đọc được không cần hover.
- **Thứ tự render DOM cố định:** (1) Top 10 tiêu thụ toàn viện vs Tồn cuối → (2) Top 5 Kho Lẻ & Top 5 Tồn cuối → (3) Cơ cấu 4 nhóm trạng thái vận động → (4) Khoa/Phòng & Xu hướng ngày → (5) Kho Chính vs Kho Lẻ → (6) Nhập · Sử dụng · Tồn cuối theo Nhóm hàng.

---

## Testing Decisions

- **Nguyên tắc:** Chỉ kiểm thử hành vi quan sát được từ bên ngoài qua 3 seam cao nhất (tầng parse thuần, tầng service với mock `SheetFeedPort`, và màn hình `/dashboard` với mock hook/SWR).
- **Seam 1 — Parser `dashboard` (`med-api`):**
  - Bỏ qua đúng dòng tổng hợp đầu/cuối bảng (`TỔNG CỘNG TOÀN VIỆN`, `TỔNG CỘNG TOÀN BỆNH VIỆN`) và dòng trống.
  - Parse đúng dấu chấm hàng nghìn, dấu phẩy thập phân, ô `  -   `, tính đúng `categories`, `topUsageItems`, `topRetailUsageItems`, `topClosingStockItems`, `movementBuckets`, và `balanceAnomalyCount`.
  - Gộp `XuatKho` + `nhap_su_dung kho le` loại trừ `Kho lẻ tây y`, gộp tên khoa chuẩn (`Sản` + `Khoa Sản`), và sắp xếp `dailyTrend` tăng dần theo ngày.
- **Seam 2 — Service `dashboard` (`med-api`):**
  - Đọc đúng các range từ `SheetConfigService`, cache theo user và bypass cache khi `refresh=true`.
  - Suy giảm an toàn khi 1 phân hệ trả `PERMISSION_DENIED`; ném `UnauthorizedException` khi gặp `UNAUTHENTICATED`.
- **Seam 3 — Màn hình `/dashboard` (`med-ui`):**
  - Bảo toàn test hiện có (trên mount ban đầu chỉ gọi `/auth/me`, giữ các tiêu đề KPI, không có `Cảnh báo date Kho Chính`).
  - Xác minh hiển thị số liệu cụ thể của 6 biểu đồ (bao gồm badge `Tồn: 0 đ`, cảnh báo mã lệch cân đối) và kiểm tra thứ tự DOM: Top 10 & Khoa/Phòng nằm **trước** 2 biểu đồ Kho Chính vs Kho Lẻ & Nhóm hàng ở cuối.

---

## Out of Scope

- Không thêm ô nhập chỉnh `hospitalReportRange` vào form `/settings` trong đợt này (giữ nguyên hợp đồng payload PUT hiện tại của `/settings`).
- Không bổ sung xuất Excel riêng trên màn hình `/dashboard` (xuất Excel chi tiết nằm ở các màn hình Kho Lẻ, Kho Chính, Thầu).
- Không ghi ngược dữ liệu hoặc chỉnh sửa file Google Sheet nguồn.
