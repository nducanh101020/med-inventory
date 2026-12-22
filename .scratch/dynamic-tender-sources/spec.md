# Specification: Danh Sách Thầu & Tiếp Liệu + Thêm Mới Nguồn Dữ Liệu Tương Đương VTTH / HCXN (`dynamic-tender-sources`)

**Status:** ready-for-agent
**Triage Label:** `ready-for-agent`
**Target Area:** `med-api` (`settings`, `auth`, `tenders`) & `med-ui` (Sidebar, `/tenders/list`, `/tenders/custom`, `/settings`)
**References:** `GLOSSARY.md` (`Gói thầu`, `Phần`, `Mã`, `Hóa chất xét nghiệm (HCXN)`, `Tên thương mại`), `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`, `.scratch/hcxn-tenders/spec.md`

---

## Problem Statement

Hiện tại nhóm **Thầu & Tiếp Liệu** chỉ hỗ trợ cứng **2 nguồn cố định** là **Vật tư tiêu hao (VTTH)** và **Hóa chất xét nghiệm (HCXN)** được khai báo trực tiếp trong cấu hình, API endpoint, danh sách quyền `/auth/me`, menu Sidebar và màn hình `/settings`.

Khi bệnh viện phát sinh thêm các file Google Spreadsheet gói thầu mới có cấu trúc bảng tương đương VTTH hoặc HCXN (như gói thầu năm mới, vật tư chuyên khoa riêng, hóa chất sinh học phân tử, sinh phẩm...), quản trị viên không thể tự thêm nguồn mới trong cấu hình mà phải sửa code. Đồng thời:
1. Nếu nhồi toàn bộ các file mới thêm trực tiếp vào menu con trên Sidebar sẽ làm thanh điều hướng bị dài và khó xem tập trung trạng thái từng gói thầu.
2. Cấu hình `/settings` hiện đang bắt buộc nhập đầy đủ Link/ID Google Sheet của tất cả phân hệ mặc định mới cho lưu, gây lỗi inline cản trở khi bệnh viện chưa dùng hết các file hoặc chỉ muốn cấu hình từng phần.

---

## Solution

Triển khai theo **Phương án B (Sidebar + Màn Danh sách xem tập trung) kết hợp Cách 1 (Quản trị Thêm/Sửa/Xóa chỉ nằm trong `/settings` đang ẩn)**:

1. **Giữ nguyên 2 màn hình quen thuộc & nâng cấp Sidebar sub-menu:**
   - Nhóm **Thầu & Tiếp Liệu** trên Sidebar giữ nguyên **`Vật tư tiêu hao (VTTH)`** (`/tenders`) và **`Hóa chất xét nghiệm (HCXN)`** (`/tenders/chemicals`), bổ sung mục **`Danh sách gói thầu`** (`/tenders/list`) để mở trang xem tập trung toàn bộ các nguồn Thầu (cùng tùy chọn ghim các nguồn hay dùng lên Sidebar).
   - Tiếp tục **ẩn `/settings` khỏi Sidebar**.
2. **Màn hình List Danh sách Gói thầu (`/tenders/list`, trong Sidebar — chỉ xem & mở chi tiết):**
   - Hiển thị thống nhất trong một bảng/lưới gồm cả **2 nguồn mặc định (`VTTH`, `HCXN`)** và **toàn bộ các nguồn mở rộng (`tenderSources`)**: Tên nguồn, Mẫu định dạng (`VTTH` / `HCXN`), Trạng thái quyền truy cập Google Sheets theo tài khoản hiện tại (`Có quyền` / `Bị khóa` / `Chưa cấu hình`), liên kết Google Sheet gốc và nút **Mở chi tiết**.
   - **Không đặt nút Thêm / Sửa / Xóa** trên `/tenders/list` để nhân viên thường không thay đổi cấu hình nguồn dùng chung toàn bệnh viện.
3. **Quản trị Nguồn Thầu & Nới lỏng Validate trong `/settings`:**
   - Thêm khu vực/tab quản lý **`Nguồn Thầu mở rộng`** ngay trong `/settings` để quản trị viên **Thêm / Sửa / Xóa / Ghim Sidebar** các file gói thầu mới (`VTTH` hoặc `HCXN`).
   - Bỏ ràng buộc bắt buộc phải nhập đủ Link/ID Google Sheet của các phân hệ cố định (`Kho Lẻ`, `Kho Chính`, `VTTH`, `HCXN`) mới cho lưu — cho phép để trống file chưa dùng mà không báo lỗi inline.
4. **Parser linh hoạt & Giao diện chi tiết dùng chung (`/tenders/custom?source=<id>`):**
   - Cho phép chọn mẫu định dạng (`VTTH` hoặc `HCXN`) để gợi ý sẵn vùng 2 sheet, kết hợp tự dò dòng header chứa cột `Mã` và tự nhận diện cột `Tên thương mại` nếu phát sinh khác biệt nhẹ giữa các file.
   - Mọi nguồn mới dùng chung route tĩnh `/tenders/custom?source=<id>` (tương thích Static Export), tái sử dụng hoàn toàn `TendersWorkspace`, KPI, biểu đồ, bộ lọc `%`, checklist đề xuất gọi hàng và xuất Excel.

---

## User Stories

1. As a nhân viên tiếp liệu/kho, I want giữ nguyên hai lối vào quen thuộc **Vật tư tiêu hao (VTTH)** và **Hóa chất xét nghiệm (HCXN)** ngay dưới **Thầu & Tiếp Liệu** trên Sidebar, so that thói quen thao tác hằng ngày không bị xáo trộn.
2. As a nhân viên/quản lý, I want có mục **Danh sách gói thầu** dưới nhóm **Thầu & Tiếp Liệu** trên Sidebar dẫn tới màn hình liệt kê tập trung toàn bộ các file gói thầu đang theo dõi (`VTTH`, `HCXN` và các file mới thêm), so that tôi tìm và mở đúng gói thầu mà không làm Sidebar bị rối.
3. As a nhân viên không được cấp quyền xem một file gói thầu mới trên Google Drive, I want nhìn thấy rõ trạng thái **`Bị khóa` / `Chưa có quyền`** ngay trên màn **Danh sách gói thầu** (và icon khóa nếu được ghim trên Sidebar), so that quyền truy cập luôn tuân thủ đúng ACL Google Sheet của từng tài khoản.
4. As a nhân viên tiếp liệu, I want khi bấm **Mở chi tiết** ở bất kỳ file nào trên `/tenders/list` đều xem được đầy đủ KPI, biểu đồ, danh sách hợp đồng, lọc `% đã thực hiện`, tìm kiếm, checklist chọn số lượng đề xuất và xuất Excel giống `VTTH` / `HCXN`, so that trải nghiệm thống nhất trên toàn bộ gói thầu.
5. As a nhân viên làm việc với file hóa chất/sinh phẩm mới có cột `Tên thương mại`, I want bảng chi tiết, ô tìm kiếm và file Excel xuất ra tự động hiển thị cột `Tên thương mại` (cùng cột `Lot / Date` khi xuất đề xuất gọi hàng), kể cả khi file để header ở dòng 1 hay dòng 2, so that parser thích ứng mượt mà với biến thể nhẹ của Google Sheet thực tế.
6. As a người quản trị, I want đường dẫn màn hình `/settings` vẫn tiếp tục ẩn khỏi Sidebar (chỉ truy cập qua URL `/settings`) và không hiện nút Thêm/Sửa/Xóa file trên `/tenders/list`, so that nhân viên thường không tự sửa cấu hình nguồn dùng chung của bệnh viện.
7. As a người quản trị, I want vào `/settings` để thêm mới, sửa, xóa hoặc ghim lên Sidebar các nguồn Google Spreadsheet gói thầu (`tenderSources`) bằng cách nhập Tên hiển thị, chọn mẫu format (`VTTH` hoặc `HCXN`), dán Link/ID Google Sheet và nhập vùng 2 sheet, so that tự thêm gói thầu mới mà không cần lập trình viên sửa code.
8. As a người quản trị, I want khi chọn mẫu (`VTTH` hoặc `HCXN`) trong `/settings`, hệ thống tự điền gợi ý sẵn tên tab & vùng ô mặc định tương ứng nhưng vẫn cho chỉnh tay, so that thao tác khai báo nhanh và ít sai sót.
9. As a người quản trị, I want lưu được cấu hình `/settings` ngay cả khi một hoặc nhiều file Google Sheet mặc định (`Kho Lẻ`, `Kho Chính`, `VTTH`, `HCXN`) đang để trống, không bị lỗi inline chặn nút Lưu, so that tôi cấu hình dần từng phân hệ hoặc chỉ bật những file bệnh viện đang dùng.
10. As a người quản trị hệ thống, I want dữ liệu cấu hình KV cũ chưa có `tenderSources` vẫn đọc hợp lệ 100%, so that việc nâng cấp không làm gián đoạn hệ thống hiện hành.

---

## Implementation Decisions

### 1. Mô hình Cấu hình Nguồn Thầu Mở Rộng (`Settings`)

- **Tương thích ngược cấu hình lưu trữ:** Giữ nguyên các trường cố định hiện có (`retailWarehouse`, `mainWarehouse`, `tenders`, `chemicalTenders`). Bổ sung trường tùy chọn **`tenderSources`** (mặc định là mảng rỗng `[]` khi chưa cấu hình hoặc đọc từ KV cũ).
- **Cấu trúc mỗi phần tử trong `tenderSources`:**
  - `id`: định danh duy nhất dạng slug lowercase (`a-z`, `0-9`, `-`), tự sinh từ `name` lúc tạo mới và giữ bất biến sau khi tạo để link `/tenders/custom?source=<id>` và cache key không đổi.
  - `name`: tên hiển thị trên màn **Danh sách gói thầu**, tiêu đề trang và mục Sidebar (nếu ghim).
  - `formatPreset`: `'vtth' | 'hcxn'` — quyết định mẫu gợi ý range mặc định, fallback parser và cấu hình xuất Excel.
  - `spreadsheetId`: ID trích xuất từ Link Google Sheets (hỗ trợ dán URL đầy đủ hoặc ID trần).
  - `contractsRange`: vùng đọc sheet hợp đồng (bắt đầu từ cột `A`; mặc định `Thông tin gói thầu!A1:S` với `vtth` hoặc `Thông tin gói thầu!A1:T` với `hcxn`).
  - `itemsRange`: vùng đọc sheet danh mục chi tiết (bắt đầu từ cột `A`; mặc định `Ban nhap thong tin VTTH!A1:AA` với `vtth` hoặc `Ban nhap thong tin HCXN!A1:U` với `hcxn`).
  - `pinnedToSidebar` *(tùy chọn, mặc định `false`)*: cho phép ghim nguồn hay dùng vào sub-menu Sidebar dưới **Thầu & Tiếp Liệu**.
- **Bỏ ràng buộc bắt buộc điền đủ mọi file trên `/settings`:**
  - Chuyển trường Link/ID Google Sheet của **tất cả các phân hệ cố định** (`retailWarehouse`, `mainWarehouse`, `tenders`, `chemicalTenders`) sang **tùy chọn (cho phép chuỗi rỗng `""`)** ở cả frontend lẫn backend schema (lưu trữ và cập nhật). Không báo lỗi inline khi để trống Link/ID của bất kỳ phân hệ nào.
  - Khi phân hệ để trống Link/ID, các module đọc dữ liệu và `/auth/me` nhận diện trạng thái **`NOT_CONFIGURED`** (`Chưa cấu hình`) mà không làm hỏng toàn bộ cấu hình hay chặn lưu các phân hệ khác; nếu người dùng để trống cả range của phân hệ chưa gắn file thì fallback về range mặc định tương ứng.
- **Validation & Bust Cache:** Không cho trùng `id` trong `tenderSources`, mỗi bản ghi chủ động thêm trong `tenderSources` bắt buộc có `name` và `spreadsheetId` hợp lệ, mọi range A1 nếu có nhập bắt buộc bắt đầu từ cột `A`. Lưu hoặc xóa cấu hình tự động xóa cache settings.

### 2. Phân quyền Động theo User (`/auth/me`)

- Giữ nguyên object `permissions` hiện tại (`tenders`, `chemicalTenders`, `retailWarehouse`, `mainWarehouse`).
- Bổ sung mảng **`tenderSources`** trong phản hồi `/auth/me`: mỗi phần tử chứa `id`, `name`, `formatPreset`, `spreadsheetId`, `pinnedToSidebar` và `permission` (`granted` | `denied`) lấy từ kết quả kiểm tra Google access token của user hiện tại.
- Chạy song song `probeSpreadsheet` cho 4 nguồn cố định (trả `NOT_CONFIGURED` nếu `spreadsheetId` rỗng) và toàn bộ các phần tử trong `tenderSources` trong cùng một lượt `getMe`; đưa tập `spreadsheetId` của `tenderSources` vào khóa cache quyền user để mọi cập nhật cấu hình mới phản ánh quyền ngay khi làm mới.

### 3. API & Parser Thích Ứng cho Nguồn Thầu Động (`Tenders`)

- Bổ sung endpoint đọc chi tiết theo nguồn: **`GET /api/v1/tenders/sources/:sourceId`** (nhận query `?refresh=true`).
  - Tra cứu `sourceId` trong `tenderSources` của `SheetConfig`; nếu không có trả `404 Not Found`.
  - Tái sử dụng chung luồng tải sheet, kiểm tra ACL và cache theo user của module Thầu hiện có (`tenders:custom:<sourceId>:<formatPreset>:...`).
- **Tái sử dụng & Làm dẻo Parser cho nguồn mở rộng:**
  - Chọn nhánh parser theo `formatPreset` (`vtth` vs `hcxn`), nhưng ở bước đọc bảng danh mục chi tiết (`itemsRange`) cho phép tự dò dòng header chứa cột `Mã` trong các dòng đầu (1..5) thay vì chỉ cố định cứng dòng 1 hoặc dòng 2, giúp các file mới đặt dòng tiêu đề lệch 1 dòng vẫn đọc được chính xác.
  - Tự phát hiện cột `Tên thương mại` qua tên header (kể cả khi chọn `formatPreset: 'vtth'` nhưng file mới có thêm cột `Tên thương mại`).

### 4. Giao diện Sidebar, Màn hình List `/tenders/list`, Màn hình Chi tiết `/tenders/custom` & `/settings` (`med-ui`)

- **Sidebar sub-menu dưới `Thầu & Tiếp Liệu` (Phương án B):**
  - Luôn giữ 3 mục cố định đầu tiên: **`Danh sách gói thầu`** (`/tenders/list`), **`Vật tư tiêu hao (VTTH)`** (`/tenders`), **`Hóa chất xét nghiệm (HCXN)`** (`/tenders/chemicals`).
  - Tự động nối thêm các mục trong `authMe.tenderSources` có `pinnedToSidebar === true` (kèm biểu tượng khóa khi `denied`).
  - **Giữ nguyên trạng thái ẩn của `/settings` (`hidden: true`)** trên Sidebar (chỉ truy cập qua URL trực tiếp `/settings`).
- **Màn hình Danh sách Thầu & Tiếp Liệu (`/tenders/list` — Read-only):**
  - Tổng hợp 1 danh sách duy nhất gồm **2 nguồn mặc định** (`VTTH` → `/tenders`, `HCXN` → `/tenders/chemicals`, gắn nhãn `Mặc định`) + **các nguồn mở rộng** (`tenderSources` → `/tenders/custom?source=<id>`).
  - Mỗi dòng/card hiển thị: Tên nguồn, Mẫu format (`VTTH` / `HCXN`), Trạng thái quyền truy cập Google (`Có quyền` / `Bị khóa` / `Chưa cấu hình`), link mở file Google Sheet gốc (khi đã cấu hình) và nút **Mở chi tiết**; hỗ trợ ô tìm kiếm và lọc nhanh theo mẫu/trạng thái quyền.
  - **Không hiển thị nút Thêm / Sửa / Xóa** nguồn trên màn hình này (quản trị nguồn nằm hoàn toàn trong `/settings`).
- **Màn hình Chi tiết `/tenders/custom` (Tương thích Static Export):**
  - Đọc `source` từ query string (`?source=<id>`) bên trong `<Suspense>` (không dùng dynamic path segment `[sourceId]`).
  - Tái sử dụng hoàn toàn `TendersWorkspace`, tự bật cột `Tên thương mại` + cột `Lot / Date` (Excel) khi `formatPreset === 'hcxn'` hoặc dữ liệu trả về có `tradeName`.
  - Xử lý rõ trạng thái thiếu `source`, `source` không tồn tại (hiển thị nút quay về `/tenders/list`) hoặc thiếu quyền đọc file Google Sheet.
- **Màn hình `/settings` (Quản trị cấu hình & Nguồn Thầu mở rộng):**
  - Bỏ kiểm tra bắt buộc điền Link/ID ở các tab `Kho Lẻ`, `Kho Chính`, `Thầu & Tiếp Liệu`, `Hóa chất XN (HCXN)` để lưu được ngay cả khi một hoặc nhiều file để trống.
  - Bổ sung tab/khu vực **`Nguồn Thầu mở rộng`** cho phép Admin Thêm, Sửa, Xóa và bật/tắt `Ghim lên Sidebar` cho từng nguồn trong `tenderSources` (khi chọn mẫu `VTTH` / `HCXN` tự điền gợi ý range mặc định); sau khi lưu tự làm mới `/auth/me?refresh=true`.

---

## Testing Decisions

- **Nguyên tắc:** Chỉ kiểm thử hành vi bên ngoài qua 3 seam cấp cao nhất, ưu tiên tái sử dụng test helper hiện có (`createMemoryKv()`, mocked `SheetFeedPort`):
  1. **Backend — Settings & Auth Seam:**
     - Lưu, cập nhật, xóa `tenderSources` qua `/settings/sheets` (bảo toàn KV cũ thiếu `tenderSources` → trả `[]`; chặn trùng `id`, range không bắt đầu từ cột `A`), đồng thời **lưu thành công khi để trống Link/ID của `retailWarehouse`, `mainWarehouse`, `tenders` hoặc `chemicalTenders`** (`spreadsheetId: ""`).
     - Gọi `/auth/me` với mock `SheetFeedPort`: kiểm tra quyền song song cho 4 module cố định (trả `NOT_CONFIGURED` nếu `spreadsheetId` rỗng) + mảng `tenderSources` (`granted` / `denied`).
  2. **Backend — Dynamic Tenders API & Adaptive Parser Seam:**
     - Gọi `GET /api/v1/tenders/sources/:sourceId` với mock `SheetFeedPort`: parse đúng cho `vtth` và `hcxn`, tự dò dòng header chứa `Mã` khi header nằm ở dòng 1 hoặc dòng 2, trả `404` khi `sourceId` không tồn tại, `refresh=true` bỏ qua cache, `PERMISSION_DENIED` trả đúng lỗi.
  3. **Frontend — Sidebar, `/tenders/list`, `/tenders/custom` & `/settings` Seam:**
     - Sidebar hiển thị `Danh sách gói thầu`, `VTTH`, `HCXN`, các nguồn được ghim có `LockIcon` khi `denied`, và **vẫn giữ `/settings` ẩn khỏi Sidebar**.
     - Màn `/tenders/list` hiển thị đủ `VTTH`, `HCXN` + `tenderSources`, lọc/tìm theo tên nguồn, trạng thái quyền, điều hướng đúng tới `/tenders`, `/tenders/chemicals`, `/tenders/custom?source=<id>`, và **không hiển thị thao tác Thêm/Sửa/Xóa**.
     - Màn `/settings` lưu thành công ngay cả khi để trống Link/ID của một hoặc nhiều phân hệ (không báo lỗi inline chặn nút Lưu) và cho phép Thêm/Sửa/Xóa/Ghim các nguồn trong `tenderSources`.
     - Màn `/tenders/custom?source=<id>` nạp dữ liệu từ `/tenders/sources/<id>`, tự bật `Tên thương mại` với `hcxn` (hoặc khi có `tradeName`), giữ nguyên checklist đề xuất và xuất Excel.

---

## Out of Scope

- Không cộng gộp tự động giá trị hợp đồng của các nguồn trong `tenderSources` vào các thẻ KPI cố định trên `/dashboard` trong đợt này *(sẽ thiết kế đồng bộ ở đợt cập nhật Dashboard & Setting tiếp theo)*.
- Không xây dựng trình ánh xạ cột thủ công từng cột (drag/drop mapping); chỉ chuẩn hóa theo 2 mẫu tương đương `VTTH` và `HCXN` có dò header linh hoạt.
- Không mở rộng cơ chế đa nguồn động cho **Kho Lẻ** hoặc **Kho Chính**.

---

## Further Notes

- Theo mô hình **Phương án B + Cách 1**, danh sách gói thầu trên Sidebar (`/tenders/list`) giữ vai trò xem & mở chi tiết an toàn cho mọi nhân viên, còn toàn bộ quyền thêm/bớt/ghim nguồn Thầu mới tập trung trong `/settings`.
