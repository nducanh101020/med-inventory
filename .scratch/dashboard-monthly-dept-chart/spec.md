# Specification: Kế Hoạch Lại Dashboard — Biểu Đồ Đường Tiêu Thụ Khoa/Phòng Theo Tháng (`dashboard-monthly-dept-chart`)

**Status:** ready-for-agent
**Triage Label:** `ready-for-agent`
**Target Area:** `med-api` (`dashboard`) & `med-ui` (`/dashboard`, `shadcn` `Alert` + `Tooltip`)
**References:** `GLOSSARY.md` (`Kho Chính`, `Kho Lẻ`, `Mã VT`, `Danh mục tiêu thụ theo Khoa/Phòng`, `Luân chuyển nội bộ Kho Lẻ`), `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`, `.scratch/dashboard-overview/spec.md`

---

## Problem Statement

Màn hình **Dashboard Tổng Quan** (`/dashboard`) hiện đang hiển thị quá nhiều biểu đồ tổng hợp (6 biểu đồ từ `BAO_CAO_TOAN_VIEN` + biểu đồ cột so sánh phân hệ) và chỉ nạp dữ liệu khi người dùng bấm nút thủ công. Trong vận hành thực tế, lãnh đạo và quản lý kho cần tập trung ngay vào **diễn biến tiêu thụ theo từng tháng của từng Khoa/Phòng từ nguồn xuất Kho Chính (`XuatKho`)** (kèm con số cụ thể cả về **số danh mục** lẫn **số tiền**) và **xu hướng giá trị sử dụng toàn viện theo ngày**, thay vì dàn trải nhiều biểu đồ ít dùng và phải bấm nút mới xem được số liệu.

---

## Solution

Quy hoạch lại màn hình `/dashboard` theo hướng tinh gọn, tự động tải khi mở trang và tập trung đúng nhu cầu theo dõi:

1. **Comment / ẩn các biểu đồ & khối tóm tắt chưa dùng:**
   - Comment/ẩn 5 biểu đồ còn lại trong cụm báo cáo toàn viện (`Top 10 sử dụng vs Tồn cuối`, `Top 5 Kho Lẻ & Tồn cuối`, `Cơ cấu 4 nhóm vận động`, `Cột ngang so sánh chi phí Khoa/Phòng`, `Kho Chính vs Kho Lẻ`, `Nhóm hàng`), ẩn biểu đồ cột `So sánh quy mô giá trị các phân hệ (VNĐ)` và 4 thẻ tóm tắt `BAO_CAO_TOAN_VIEN`.
   - Ngừng đọc sheet `BAO_CAO_TOAN_VIEN` trên API `/dashboard` (chỉ đọc `XuatKho` Kho Chính và `nhap_su_dung kho le` Kho Lẻ cho 2 biểu đồ còn lại), giảm chi phí gọi Google Sheets.
   - Giữ nguyên header + bộ lọc `Từ ngày – Đến ngày` + nút `Làm mới` / `Kiểm tra lại quyền`, 4 thẻ KPI phân hệ đầu trang và 4 thẻ truy cập nhanh phân hệ cuối trang.
2. **Hiển thị 2 biểu đồ trên `/dashboard` (ưu tiên biểu đồ đường mới ở trên cùng):**
   - **Biểu đồ 1 (trên cùng, toàn chiều ngang):** **Biểu đồ đường (`LineChart`) Tiêu thụ từng Khoa/Phòng theo từng tháng** lấy dữ liệu thuần từ `XuatKho` (**Kho Chính**), mỗi điểm `(Khoa, Tháng)` có đủ **Số tiền (`VNĐ`)** và **Số danh mục (`Mã VT` duy nhất)**. Mặc định bật **Top 5 khoa** tiêu thụ cao nhất kèm bộ chọn bật/tắt từng khoa, nhãn số trực tiếp khi xem ít khoa và bảng số liệu chi tiết `(Khoa × Tháng)` bên dưới.
   - **Biểu đồ 2 (bên dưới):** Giữ lại **Xu hướng giá trị sử dụng toàn viện theo ngày** (`XuatKho` loại trừ `Kho lẻ*` + `nhap_su_dung kho le`).
3. **Minh bạch nguồn dữ liệu & quy tắc lọc bằng component shadcn:**
   - Thêm thành phần `Alert` hiển thị ghi chú rõ ràng rằng dữ liệu biểu đồ đã loại trừ **Luân chuyển nội bộ Kho Lẻ** (`Kho lẻ tây y`, `Kho lẻ nội trú`) và chuẩn hóa tên Khoa/Phòng.
   - Gắn nút icon `(i)` kèm `Tooltip` ở góc phải từng biểu đồ để khi hover hiển thị chính xác tên Sheet nguồn, các cột đọc và công thức tính.
4. **Tự động tải & cache khi vào trang:**
   - Khi người dùng truy cập `/dashboard`, tự động gọi `/dashboard` ngay (tận dụng cache theo phiên user trên server và SWR), vẫn giữ nút `Làm mới` (`?refresh=true`) khi muốn ép đọc lại từ Google Sheets.

---

## User Stories

1. As a lãnh đạo/quản lý kho, I want ngay khi mở `/dashboard` thì dữ liệu biểu đồ được tự động tải luôn (dùng cache theo phiên, có nút `Làm mới` để cập nhật khi cần), so that tôi xem được biểu đồ ngay lập tức mà không phải bấm nút tải thủ công mỗi lần vào trang.
2. As a lãnh đạo/quản lý kho, I want màn hình `/dashboard` được dọn gọn bằng cách comment/ẩn các biểu đồ cũ và 4 thẻ `BAO_CAO_TOAN_VIEN`, chỉ giữ lại biểu đồ đường tiêu thụ Khoa/Phòng theo tháng ở trên cùng và biểu đồ xu hướng giá trị sử dụng toàn viện theo ngày bên dưới, so that màn hình tập trung vào đúng số liệu cần theo dõi hằng ngày.
3. As a quản lý Kho Chính, I want xem biểu đồ đường đa tuyến (mỗi Khoa/Phòng một đường màu theo từng tháng `MM/YYYY`) tổng hợp từ sheet `XuatKho`, so that nhìn rõ khoa nào tăng/giảm tiêu thụ qua từng tháng trong năm.
4. As a quản lý Kho Chính, I want mỗi điểm `(Khoa, Tháng)` thể hiện rõ cả **Số tiền (`SUM Giá trị sử dụng`)** và **Số danh mục (số `Mã VT` duy nhất đã xuất trong tháng sau chuẩn hóa)** trong Tooltip khi rê chuột, trên nhãn điểm (khi xem tối đa 2 khoa) và trong bảng đối chiếu gọn bên dưới biểu đồ, so that vừa thấy quy mô chi phí vừa biết độ đa dạng mặt hàng từng khoa đã lĩnh.
5. As a quản lý Kho Chính, I want biểu đồ mặc định chọn sẵn **Top 5 khoa có tổng giá trị tiêu thụ cao nhất** và cung cấp bộ chọn bật/tắt từng khoa (kèm nút chọn nhanh `Top 5` / `Tất cả`), so that biểu đồ không bị rối khi bệnh viện có nhiều khoa phòng mà vẫn so sánh được bất kỳ khoa nào khi cần.
6. As a quản lý kho, I want các dòng xuất **Luân chuyển nội bộ Kho Lẻ** (`Kho lẻ tây y`, `Kho lẻ nội trú`) trên `XuatKho` tiếp tục bị loại trừ khỏi biểu đồ Khoa/Phòng theo tháng và tên khoa rút gọn được chuẩn hóa thống nhất, so that đường biểu đồ phản ánh đúng tiêu thụ của từng khoa lâm sàng/cận lâm sàng.
7. As a quản lý kho, I want thấy hộp ghi chú rõ ràng bằng component `Alert` ngay tại khu vực biểu đồ về việc đã loại trừ luân chuyển nội bộ sang Kho Lẻ, so that không hiểu nhầm tổng xuất trên biểu đồ với tổng xuất cả luân chuyển nội bộ của Kho Chính.
8. As a người xem báo cáo, I want rê chuột vào icon thông tin `(i)` ở góc phải của từng biểu đồ (`Tooltip`) để xem chính xác dữ liệu biểu đồ đang lấy từ sheet nào, cột nào và tính theo công thức nào, so that tin tưởng và dễ đối chiếu lại với file Google Sheet gốc.
9. As a quản lý kho đang dùng bộ lọc `Từ ngày – Đến ngày` trên `/dashboard`, I want cả biểu đồ đường Khoa/Phòng theo tháng lẫn biểu đồ xu hướng toàn viện theo ngày cùng cập nhật động theo khoảng ngày đã chọn, so that xem được riêng từng quý hoặc từng giai đoạn mong muốn.
10. As a nhân viên chỉ được cấp quyền xem Kho Chính (không có quyền Kho Lẻ) hoặc ngược lại, I want màn `/dashboard` vẫn suy giảm an toàn hiển thị phần biểu đồ có quyền và báo trạng thái nguồn còn lại mà không sập trang, so that vẫn khai thác được dữ liệu mình được phép xem.

---

## Implementation Decisions

### 1. API & Parser Dashboard (`med-api`)

- **Loại bỏ lượt đọc `BAO_CAO_TOAN_VIEN` trên `/dashboard`:** Khi xử lý yêu cầu tổng hợp Dashboard, không gọi thêm range `hospitalReportRange` (`BAO_CAO_TOAN_VIEN`) sang Google Sheets; chỉ giữ luồng đọc `XuatKho` (Kho Chính) và `nhap_su_dung kho le` (Kho Lẻ) cho hai biểu đồ còn lại. *(Giữ cấu hình setting `hospitalReportRange` tương thích ngược bình thường để không làm gãy `/settings`.)*
- **Bổ sung tổng hợp tiêu thụ Khoa/Phòng theo tháng từ `XuatKho` (`monthlyDepartmentUsage`):**
  - Nguồn dữ liệu: chỉ đọc các dòng hợp lệ của `XuatKho` (`Kho Chính`).
  - Lọc theo khoảng `from` / `to` (nếu có); bỏ qua dòng thiếu ngày sử dụng hợp lệ và loại trừ các dòng thuộc **Luân chuyển nội bộ Kho Lẻ** (tên khoa bắt đầu bằng `Kho lẻ`, không phân biệt dấu/hoa thường).
  - Chuẩn hóa tên Khoa/Phòng theo bảng quy đổi chuẩn hiện có của Dashboard (như `Sản` → `Khoa Sản`, `Nhi` → `Khoa Nhi`...).
  - Nhóm theo khóa `(department, month)` với `month` dạng `YYYY-MM`:
    - **Số tiền (`usageValueVnd`):** tổng `Giá trị sử dụng` (làm tròn VNĐ).
    - **Số danh mục (`catalogCount`):** kích thước tập **`Mã VT` duy nhất** (chuẩn hóa trim + in hoa) phát sinh trong tháng tại khoa đó.
  - Trả về danh sách `months` tăng dần (`YYYY-MM`), danh sách `departments` sắp xếp giảm dần theo tổng giá trị tiêu thụ toàn kỳ (`totalUsageValueVnd`, kèm `totalCatalogCount` duy nhất toàn kỳ và chuỗi điểm đầy đủ theo từng tháng với `0` cho tháng không phát sinh để vẽ đường liên tục), cùng `mainSourceStatus`.
- **Giữ nguyên phần `Xu hướng giá trị sử dụng toàn viện theo ngày` (`dailyTrend`):** Tổng hợp theo ngày từ `XuatKho` (loại trừ `Kho lẻ*`) và `nhap_su_dung kho le`, hỗ trợ lọc `from` / `to` và suy giảm an toàn khi thiếu quyền 1 trong 2 nguồn.

### 2. Giao diện `/dashboard` & Thứ tự Thành phần (`med-ui`)

- **Tự động tải khi mount & nút `Làm mới`:**
  - Cập nhật hook tải dữ liệu Dashboard để **tự động kích hoạt fetch ngay khi người dùng đã xác thực và khoảng ngày hợp lệ** (`refresh: false`, dùng cache server + SWR), không yêu cầu bấm nút `"Tải biểu đồ toàn viện"` mới chạy; giữ nút **`Làm mới`** (`refresh: true`) khi muốn ép tải lại dữ liệu mới nhất.
  - Khi đổi `Từ ngày` hoặc `Đến ngày` (với khoảng hợp lệ), dữ liệu tự cập nhật theo key SWR tương ứng.
- **Comment / Ẩn các khối cũ không dùng trên `/dashboard`:**
  - Comment lại đoạn render 4 thẻ tóm tắt `BAO_CAO_TOAN_VIEN`, 5 biểu đồ còn lại trong `DashboardOverviewCharts` (giữ mã nguồn ở dạng comment chú thích rõ ràng để có thể bật lại nếu cần sau này) và comment lại biểu đồ cột `So sánh quy mô giá trị các phân hệ (VNĐ)`.
  - Giữ nguyên 4 thẻ KPI đầu trang (`Tồn kho chính`, `Tiêu thụ Kho Lẻ`, `Tổng giá trị Gói thầu`, `Gói thầu Hóa chất XN`), bộ lọc ngày, nút `Làm mới` / `Kiểm tra lại quyền`, và 4 thẻ phân hệ cuối trang.
- **Biểu đồ 1 (trên cùng, full-width) — Biểu đồ đường Tiêu thụ Khoa/Phòng theo từng tháng (`XuatKho`):**
  - Dùng `Alert` (cài từ shadcn registry) ngay trong phần biểu đồ để ghi chú rõ dữ liệu chỉ lấy từ `XuatKho` (Kho Chính), đã loại trừ **Luân chuyển nội bộ Kho Lẻ** (`Kho lẻ tây y`, `Kho lẻ nội trú`) và chuẩn hóa tên Khoa/Phòng.
  - Góc phải tiêu đề biểu đồ có nút icon `(i)` gắn `Tooltip` (của shadcn) hiển thị thông tin nguồn (`Sheet XuatKho` — Kho Chính; các cột `Ngày sử dụng`, `Khoa phòng`, `ID VT` / `Mã VT`, `Giá trị sử dụng`; công thức `distinct Mã VT` + `SUM Giá trị sử dụng`).
  - Mặc định chọn **Top 5 khoa** có tổng tiền xuất cao nhất (số lượng tối đa mặc định = 5), cung cấp bộ chọn/toggle từng khoa (chỉ các khoa có trong dữ liệu) và nút chọn nhanh `Top 5` / `Tất cả`.
  - Biểu đồ đường Recharts (`LineChart`) hiển thị trục hoành là tháng (`MM/YYYY`), trục tung là giá trị VNĐ rút gọn, mỗi khoa được chọn là một đường màu semantic riêng biệt.
  - Tooltip biểu đồ hiển thị cả **Số tiền (đ)** và **Số danh mục (mã VT)** cho từng đường tại tháng đang rê chuột; khi chỉ chọn `≤ 2` khoa thì hiển thị nhãn số trực tiếp trên điểm để không chồng chữ; phía dưới biểu đồ có bảng ma trận gọn `(Khoa × Tháng)` trình bày trực tiếp số tiền và số danh mục cho từng tháng của các khoa đang chọn.
- **Biểu đồ 2 (bên dưới) — Xu hướng giá trị sử dụng toàn viện theo ngày:**
  - Giữ nguyên `AreaChart` `dailyTrend`, bổ sung nút icon `(i)` gắn `Tooltip` ở góc phải giải thích nguồn (`XuatKho` Kho Chính trừ `Kho lẻ*` + `nhap_su_dung kho le` Kho Lẻ, nhóm theo ngày sử dụng).

### 3. Đồng bộ Tài liệu Nghiệp vụ

- Cập nhật tài liệu nghiệp vụ Dashboard tổng quan để phản ánh đúng bộ 2 biểu đồ mới và cách tính theo tháng từ `XuatKho`.

---

## Testing Decisions

- **Nguyên tắc:** Chỉ kiểm thử hành vi quan sát được bên ngoài qua 3 seam cấp cao nhất, sử dụng test helper hiện có (mock `SheetFeedPort`, SWR + `AuthProvider` + mocked `fetch`):
  1. **Backend — Parser `dashboard` (`med-api`):**
     - Tổng hợp đúng `monthlyDepartmentUsage` từ `XuatKho`: gom theo tháng `YYYY-MM`, đếm đúng **số danh mục duy nhất** (`distinct Mã VT` sau chuẩn hóa viết hoa/trim dù xuất lặp mã trong cùng tháng), cộng đúng `SUM(Giá trị sử dụng)`, loại trừ `Kho lẻ tây y` / `Kho lẻ nội trú`, chuẩn hóa tên khoa rút gọn, lọc đúng theo khoảng `from`/`to`, sắp xếp tháng tăng dần và khoa giảm dần theo tổng tiền.
     - Vẫn bảo toàn hành vi tổng hợp `dailyTrend` của `crossDepartmentUsage`.
  2. **Backend — Service `dashboard` (`med-api`):**
     - `getOverview` không gọi đọc `hospitalReportRange` (`BAO_CAO_TOAN_VIEN`) sang `SheetFeedPort`; chỉ gọi `outboundRange` (Kho Chính) và `historyRange` (Kho Lẻ), giữ cache theo user, `?refresh=true` bypass cache, và suy giảm an toàn `NOT_CONFIGURED` / `PERMISSION_DENIED` độc lập giữa 2 nguồn.
  3. **Frontend — `/dashboard`, `DashboardOverviewCharts` & `AuthGate` (`med-ui`):**
     - Cập nhật `auth-gate.spec.tsx`: khi mount `/dashboard` tự động gọi `/auth/me` và `/dashboard` (cache), không gọi `/tenders`, `/retail-warehouse`, `/main-warehouse`.
     - Màn `/dashboard` render **Alert ghi chú loại trừ `Kho lẻ*`**, **Tooltip info `(i)`** ở góc biểu đồ (khi hover/focus hiện tên sheet/cột/công thức), biểu đồ đường **Tiêu thụ Khoa/Phòng theo tháng** ở trên biểu đồ **Xu hướng toàn viện theo ngày**, chọn mặc định Top 5 khoa, cho phép bật/tắt khoa, hiển thị cả **Số tiền** và **Số danh mục** ở Tooltip/nhãn điểm (khi ≤ 2 khoa)/bảng chi tiết bên dưới, và ẩn/không render 5 biểu đồ cũ, 4 thẻ `BAO_CAO_TOAN_VIEN` cũng như biểu đồ cột `So sánh quy mô giá trị các phân hệ`.

---

## Out of Scope

- Không xóa vĩnh viễn code của `BAO_CAO_TOAN_VIEN` parser hay component biểu đồ cũ (chỉ comment phần hiển thị UI và ngừng fetch `BAO_CAO_TOAN_VIEN` trên `/dashboard` theo yêu cầu).
- Không thay đổi màn hình **Kho Chính**, **Kho Lẻ**, **Thầu & Tiếp Liệu** hay **Cấu hình `/settings`**.
- Không bổ sung xuất Excel riêng trên màn hình `/dashboard`.

---

## Further Notes

- Nếu sau này cần bật lại các biểu đồ phân tích từ `BAO_CAO_TOAN_VIEN`, chỉ cần mở lại lượt đọc range `hospitalReportRange` trong `DashboardService` và bỏ comment phần render tương ứng trên UI.
