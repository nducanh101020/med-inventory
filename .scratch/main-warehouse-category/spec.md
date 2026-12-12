# Specification: Cột "Loại vật tư" cho bảng Kho Chính (`main-warehouse-category`)

**Status:** ready-for-agent
**Target Area:** `med-api` (module `main-warehouse` + module `settings`) & `med-ui` (màn hình `/main-warehouse` + màn hình `/settings`)
**References:** `GLOSSARY.md` (Mã VT, Loại vật tư), `PLAN_NGHIEP_VU.md` §4.1 / §4.4.2 / §4.4.3 / §5.2, `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`

---

## Problem Statement

Khi làm việc trên bảng **Kho Chính** (`/main-warehouse`), người quản lý kho chỉ thấy **Mã VT, Tên dùng chung, Tên thương mại, Quy cách, ĐVT** và các chỉ số tồn kho. Bảng **không cho biết mặt hàng đó thuộc nhóm nào** — `Vật tư`, `Hóa chất`, hay `Vật tư y dụng cụ khác`.

Trong khi đó, tab danh mục **`DM_VatTu`** của *đúng file kho chính* (`The_kho_dien_tu_CSDL`) **đã có cột `K` = `Loại vật tư`**. Thông tin nằm ngay trong hệ thống, nhưng màn hình không lấy và không hiển thị.

Hậu quả trên thực tế:

- Muốn biết một mã là vật tư hay hóa chất, người dùng phải mở file Google Sheet riêng và **tìm tay theo từng mã** — mỗi lần tra là một lần rời màn hình.
- Không **lọc** được nhóm vật tư: không có cách xem riêng "toàn bộ hóa chất đang tồn" hay "toàn bộ vật tư y dụng cụ khác" để kiểm kê.
- File **xuất Excel** ra không có cột này, nên báo cáo gửi đi cũng thiếu thông tin phân loại.
- Bảng **Kho Lẻ** thì đã hiển thị "Loại vật tư" (lấy từ cột `Loại vật tư` của `XNT_KHOLE`) → hai màn hình cùng nói về một bệnh viện nhưng **một có, một không**, gây nhầm lẫn khi đối chiếu chéo.

---

## Solution

Bổ sung **cột "Loại vật tư"** cho bảng **Kho Chính**, lấy từ tab **`DM_VatTu`** (cột `K`) **cùng file kho chính**, nối vào từng dòng theo khóa **`Mã VT`** (đã chuẩn hoá `.trim().toUpperCase()`).

Cột mới hiển thị **ngay sau `ĐVT`** — đúng vị trí tương đối của bảng Kho Lẻ (`ID VT │ Tên vật tư / hóa chất │ ĐVT │ Loại vật tư`), để hai màn hình có cùng một trục thông tin mô tả vật tư rồi mới đến khối số liệu.

Kèm theo:

- **Bộ lọc "Lọc theo Loại vật tư"** trên thanh công cụ (đặt cạnh các bộ lọc `Cảnh báo date` và `Trạng thái Tồn kho` hiện có).
- **Cột "Loại vật tư"** trong file Excel xuất ra từ bảng Kho Chính.
- **Ô cấu hình range** cho tab `DM_VatTu` trong màn hình `/settings`, đúng cơ chế các range khác.

Vì `DM_VatTu` nằm **cùng spreadsheet** với `TongHop`/`NhapKho`/`XuatKho`, toàn bộ dữ liệu Kho Chính vẫn được đọc bằng **một lần `batchGet` duy nhất** (4 range) — không phát sinh truy cập chéo sang file kho lẻ, không cần thêm quyền Google Drive, không phát sinh module coupling giữa hai phân hệ.

---

## User Stories

1. As a quản lý kho, I want thấy **Loại vật tư** ngay trên bảng Kho Chính, so that tôi biết mặt hàng là vật tư, hóa chất hay vật tư y dụng cụ khác mà không phải mở file Google Sheet.
2. As a quản lý kho, I want cột **Loại vật tư** nằm ngay sau cột **ĐVT**, so that phần thông tin mô tả vật tư gom cạnh nhau giống bảng Kho Lẻ.
3. As a quản lý kho, I want thấy `-` ở cột Loại vật tư khi một mã không có trong danh mục `DM_VatTu`, so that tôi phân biệt được "chưa có phân loại" với "chưa có dữ liệu".
4. As a quản lý kho, I want mã vật tư viết khác hoa/thường (`ure019` vs `URE019`) vẫn khớp danh mục, so that tôi không bị mất phân loại chỉ vì lỗi gõ trong sheet.
5. As a quản lý kho, I want mã có dấu tiếng Việt và khoảng trắng (`BỘ 001`) vẫn khớp danh mục, so that các mã đặc biệt không bị bỏ sót.
6. As a quản lý kho, I want khi một mã xuất hiện nhiều dòng trong `DM_VatTu` thì lấy **dòng đầu tiên**, so that kết quả hiển thị ổn định và không nhấp nháy theo thứ tự sheet.
7. As a quản lý kho, I want **lọc** bảng theo Loại vật tư, so that tôi kiểm kê riêng toàn bộ hóa chất đang tồn.
8. As a quản lý kho, I want bộ lọc Loại vật tư **kết hợp được** với bộ lọc Cảnh báo date và Trạng thái Tồn kho, so that tôi xác định được nhóm hóa chất sắp hết hạn và còn tồn.
9. As a quản lý kho, I want **tìm kiếm** được theo tên loại vật tư, so that gõ "Hóa chất" ra đúng nhóm hóa chất.
10. As a quản lý kho, I want **xuất Excel** bảng Kho Chính có kèm cột Loại vật tư, so that báo cáo gửi đi không bị thiếu thông tin phân loại.
11. As a quản lý kho, I want file Excel xuất ra **đúng theo bộ lọc đang áp dụng**, so that số liệu khớp với những gì tôi đang xem.
12. As a quản lý kho, I want thấy cột Loại vật tư dạng **nhãn (badge)** giống bảng Kho Lẻ, so that hai màn hình nhìn giống nhau.
13. As a quản lý kho, I want không bị thêm **thẻ KPI** mới, so that phần tóm tắt vẫn tập trung vào tiền, tồn và hạn dùng.
14. As a quản lý kho, I want **bảng Kho Lẻ giữ nguyên** nguồn dữ liệu hiện tại, so that thay đổi này không làm xáo trộn màn hình đang chạy ổn định.
15. As a quản lý kho, I want màn hình Kho Chính **không phụ thuộc quyền truy cập file kho lẻ**, so that tôi vẫn xem được kho chính dù không được mở file kho lẻ.
16. As a quản lý kho, I want màn hình Kho Chính **không sập** khi tab `DM_VatTu` bị đổi tên hoặc hỏng cấu trúc, so that tôi vẫn quản lý được tồn kho.
17. As a quản lý kho, I want biết **ngay** khi cột Loại vật tư không tải được (thay vì hiện `-` ở mọi dòng mà không có manh mối), so that tôi biết cần sửa cấu hình.
18. As a quản trị viên, I want **cấu hình được** range của tab `DM_VatTu` trong màn hình `/settings`, so that tôi không phải sửa code và deploy lại khi bệnh viện thêm bớt cột trong danh mục.
19. As a quản trị viên, I want cấu hình range đã lưu của bệnh viện **không bị mất** khi hệ thống nâng cấp thêm một ô cấu hình mới, so that không phải cấu hình lại toàn bộ sheet.
20. As a quản trị viên, I want có **range mặc định** hợp lệ khi chưa cấu hình, so that tính năng dùng được ngay sau khi nâng cấp.
21. As a quản trị viên, I want mỗi lần tải bảng Kho Chính **không tăng số lần gọi Google Sheets API**, so that không vượt hạn mức và không chậm màn hình.
22. As a quản trị viên, I want dữ liệu bảng Kho Chính vẫn được **cache theo từng người dùng** như hiện tại, so that không rò rỉ dữ liệu kho giữa các tài khoản.
23. As a quản trị viên, I want nút **làm mới dữ liệu** vẫn ép đọc lại được toàn bộ 4 tab, so that tôi thấy danh mục vừa được sửa ngay lập tức.
24. As a lập trình viên, I want parser `DM_VatTu` **tự dò dòng header** và nhận nhiều biến thể tên cột, so that sheet bệnh viện tự ý đổi tên cột không làm hỏng dữ liệu.
25. As a lập trình viên, I want parser **không bao giờ rơi về index cột mặc định** khi không tìm thấy cột, so that tôi không bao giờ đọc nhầm cột khác mà không có manh mối.
26. As a lập trình viên, I want danh mục vật tư được parse ở **tầng domain thuần** (không phụ thuộc NestJS HTTP), so that giữ đúng kiến trúc đã chốt trong ADR-0002.
27. As a nhân viên bệnh viện phụ trách đồng bộ danh mục, I want biết rằng `DM_VatTu` tồn tại ở **hai file** và bản trong file kho chính phải được copy đồng bộ thủ công, so that tôi không tưởng hai bản tự cập nhật lẫn nhau.
28. As a người đối chiếu giữa hai kho, I want cùng một mã vật tư hiện cùng kiểu nhãn loại ở cả Kho Chính và Kho Lẻ, so that tôi đối chiếu số liệu hai nguồn mà không bị lệch định nghĩa.

---

## Implementation Decisions

### 1. Nguồn dữ liệu & khóa nối

1. **Nguồn:** tab **`DM_VatTu`** trong spreadsheet kho chính (`The_kho_dien_tu_CSDL`), cột **`K`** = `Loại vật tư`.
2. **Khóa nối:** `Mã VT` của `DM_VatTu` ↔ `Mã VT` của `TongHop` (cột `A`), khớp sau khi chuẩn hoá `.trim().toUpperCase()` — dùng lại helper chuẩn hoá mã đã có sẵn trong tầng parse (giữ nguyên dấu tiếng Việt, ví dụ `BỘ 001`).
3. **Trùng mã:** lấy **dòng đầu tiên** trong `DM_VatTu`.
4. **Mã không có trong danh mục:** giá trị rỗng → hiển thị `-`. **Không** fallback sang `XuatKho!F` (đã chốt: không dùng nguồn giao dịch để suy ra phân loại danh mục).
5. **Đọc cùng một nguồn tệp:** `DM_VatTu` nằm cùng spreadsheet với `TongHop`/`NhapKho`/`XuatKho` → không đọc chéo sang file kho lẻ, không phát sinh yêu cầu quyền Drive mới, không coupling giữa module `main-warehouse` và module `retail-warehouse`.

### 2. Parse danh mục `DM_VatTu` (tầng domain thuần)

6. Hàm parse mới nằm cạnh các hàm parse sẵn có của module `main-warehouse`, nhận `string[][]` và trả về **Map** khóa-mã-đã-chuẩn-hoá → giá trị loại vật tư.
7. **Tự dò dòng header:** quét các dòng đầu của tab để tìm dòng chứa header, thay vì hardcode vị trí dòng.
8. **Nhận nhiều biến thể tên cột:** cột khóa nhận `Mã VT` / `ID VT` / `Mã vật tư`; cột loại nhận `Loại vật tư` / `Loại vật tư, hóa chất`. Khớp theo chuẩn hoá trim + không phân biệt hoa thường, giống hàm resolve header hiện có.
9. **Không bao giờ rơi về index cột mặc định** (khác helper resolve header hiện tại, vốn fallback về index khi không khớp → đọc nhầm cột mà không báo lỗi). Khi không tìm thấy cột bắt buộc:
   - **không** ném lỗi làm sập màn hình Kho Chính;
   - ghi **cảnh báo rõ ràng** ở log phía server (nêu tên tab và tên cột không tìm thấy);
   - trả về danh mục rỗng → mọi dòng hiển thị `-`.
10. Giá trị loại rỗng trong sheet → chuẩn hoá thành chuỗi rỗng ở tầng domain; quyết định hiển thị `-` thuộc về tầng UI.

### 3. Hợp đồng API

11. Kiểu dữ liệu dòng bảng Kho Chính được bổ sung **một trường mới** mang giá trị loại vật tư (chuỗi; rỗng khi không khớp danh mục).
12. **Hợp đồng phản hồi** của endpoint bảng Kho Chính giữ nguyên cấu trúc hiện tại, chỉ bổ sung trường mới — không đổi tên/xoá trường cũ, không phá vỡ client đang chạy.
13. **KPI** không đổi (đã chốt không thêm KPI theo loại vật tư).

### 4. Đọc dữ liệu & cache

14. Service Kho Chính đọc **4 range trong 1 lần gọi** batchGet (tổng hợp + nhập kho + xuất kho + danh mục). Không tăng số lần gọi mạng so với hiện tại.
15. **Cache key** của snapshot phải chứa **range danh mục** — nếu không, đổi cấu hình range sẽ không được phản ánh trong cache.
16. Cache vẫn **theo từng người dùng** và TTL ngắn như hiện tại; `?refresh=true` vẫn ép đọc lại toàn bộ 4 tab (đúng ADR-0001 và ADR-0002).
17. **Range danh mục là tuỳ chọn cho lần đọc.** Vì `DM_VatTu` là bản copy thủ công của bệnh viện, một tab bị đổi tên/xoá sẽ khiến Google từ chối **cả** `batchGet` (400) → nếu không xử lý thì **cả màn hình Kho Chính hỏng**, vi phạm user story 16. Quy tắc: bình thường vẫn **một lần đọc 4 range**; nếu lần đọc đó lỗi thì log warning nêu range danh mục và **thử lại một lần chỉ với 3 range cốt lõi** → danh mục rỗng, mọi mã hiển thị `-`, màn hình vẫn phục vụ. Trạng thái `UNAUTHENTICATED` / `PERMISSION_DENIED` không bị nuốt (chúng là status trả về, không phải exception). `?refresh=true` đọc lại và tự phục hồi khi tab được sửa lại.

### 5. Cấu hình range của `DM_VatTu` (màn hình `/settings`)

17. Thêm **một slot range mới** cho kho chính, cùng cơ chế với `TongHop`/`NhapKho`/`XuatKho`: tên tab + dải ô bắt đầu bằng cột `A`, mặc định là dải của tab `DM_VatTu`.
18. **Tương thích ngược (bắt buộc):** trong schema đọc cấu hình đã lưu, trường mới phải là **tuỳ chọn**; nếu bắt buộc thì toàn bộ cấu hình đang lưu trong KV (chưa có trường này) sẽ **fail validate** và bị coi là hỏng → adapter đọc trả về rỗng → hệ thống rơi về giá trị mặc định môi trường (mà các ID spreadsheet mặc định đang **rỗng**) → **mất sạch cấu hình sheet của bệnh viện**. Vì vậy: tuỳ chọn ở schema đọc + **fallback về hằng range mặc định** khi dựng cấu hình phản hồi.
19. Trong schema **cập nhật** (đang `strict`) trường mới là **bắt buộc**, và form `/settings` phải gửi kèm — đảm bảo cấu hình luôn đủ 4 range cho kho chính.
20. Màn hình `/settings` thêm **ô nhập range** cho tab danh mục, cạnh 3 range kho chính hiện có, hiển thị giá trị đang áp dụng.

### 6. Giao diện màn hình `/main-warehouse`

21. **Cột "Loại vật tư"** đặt ngay sau cột `ĐVT`, hiển thị dạng nhãn (badge) viền như cột cùng loại ở bảng Kho Lẻ; khi không có giá trị thì hiện `-` dạng chữ thường.
22. **Bộ lọc "Lọc theo Loại vật tư"**: dropdown `Tất cả` + danh sách loại thực tế có trong dữ liệu đang lọc, đặt cạnh các bộ lọc hiện có.
23. **Tìm kiếm** bao gồm giá trị loại vật tư.
24. **Xuất Excel**: cột "Loại vật tư" được thêm vào bảng xuất bảng chính, đặt ngay sau `ĐVT` (khớp thứ tự cột trên màn hình), giữ nguyên quy tắc giữ `Mã VT`/`Số Lô` dạng text.
25. Drill-down lịch sử nhập/xuất kho **không đổi**.

### 7. Vận hành

26. `DM_VatTu` tồn tại ở **hai file** (bản gốc ở file kho lẻ, bản sao ở file kho chính đã có thêm cột `K`). Màn hình Kho Chính chỉ dùng **bản trong file kho chính**. Việc cập nhật bản sao khi danh mục gốc thay đổi là **thao tác thủ công của bệnh viện** — không có cơ chế tự đồng bộ. Rủi ro này đã được ghi trong `PLAN_NGHIEP_VU.md` §4.1.

---

## Testing Decisions

### Nguyên tắc

Chỉ test **hành vi quan sát được từ bên ngoài** (hợp đồng API, dữ liệu hiển thị trên màn hình, nội dung file xuất ra, hành vi lưu/đọc cấu hình). Không assert vào chi tiết triển khai nội bộ (thứ tự hàm, tên biến, cấu trúc Map). Ưu tiên **seam cao nhất có sẵn** — không tạo seam mới.

### 4 seam được chốt (tất cả là file test đang tồn tại trong repo)

| Seam | Tệp test hiện có | Cần kiểm chứng |
|---|---|---|
| **1. Parse danh mục** | test của parser module `main-warehouse` | Tự dò đúng dòng header khi sheet có dòng tiêu đề phía trên; nhận đúng biến thể tên cột khóa và cột loại; chuẩn hoá khoá (hoa/thường, khoảng trắng, dấu tiếng Việt); **trùng mã → dòng đầu tiên**; mã vật tư không có trong danh mục → không có giá trị; sheet thiếu cột → trả danh mục rỗng chứ **không** đọc nhầm cột khác |
| **2. Service + đọc sheet** | test của service module `main-warehouse` | Xác nhận **một lần** gọi đọc sheet với **4 range**; cache key chứa range danh mục; phản hồi endpoint mang trường loại vật tư đã map đúng; `?refresh=true` ép đọc lại |
| **3. Cấu hình** | test của service `settings` | Cấu hình đã lưu **thiếu** trường mới vẫn đọc được và **không bị coi là hỏng** (bảo vệ tương thích ngược); chưa cấu hình → trả về range mặc định; payload cập nhật thiếu trường mới → bị từ chối; payload đủ → lưu và trả về |
| **4. Giao diện** | test màn hình `/main-warehouse` (render trang thật, chặn mạng) | Cột "Loại vật tư" xuất hiện **đúng vị trí** sau `ĐVT` với giá trị đúng; mã không khớp hiện `-`; **lọc** theo loại vật tư lọc đúng tập dòng; **lọc kết hợp** với bộ lọc khác vẫn đúng; **tìm kiếm** theo loại ra kết quả; **xuất Excel** có cột "Loại vật tư" đúng vị trí và đúng giá trị |

### Prior art

- Seam 1 & 2 theo khuôn của các test parser/service sẵn có của module `main-warehouse` (fixture `string[][]` mô phỏng grid sheet, adapter sheet-feed giả lập, adapter cache giả lập).
- Seam 3 theo khuôn test của service `settings` (payload hợp lệ / không hợp lệ, fallback khi chưa cấu hình).
- Seam 4 theo khuôn test màn hình `/main-warehouse` hiện có: render trang thật với `fetch` bị chặn, fixture response, giả lập `write-excel-file` để đọc nội dung sheet xuất ra.

### Không làm

- **Không** thêm e2e mới: seam service + seam UI đã phủ hợp đồng API và hành vi màn hình; repo cũng khuyến nghị tránh bộ e2e rộng.
- **Không** viết test cho UI con (component đơn lẻ) — hành vi quan sát được đã được phủ ở seam màn hình.

---

## Out of Scope

1. **Không đổi bảng Kho Lẻ** — vẫn lấy "Loại vật tư" từ `XNT_KHOLE` như hiện tại; không thêm filter/cột mới cho màn hình đó.
2. **Không sửa mô tả cấu trúc `XNT_KHOLE`** trong `PLAN_NGHIEP_VU.md` §3.1/§3.3 (phần Màn hình 2) — đã thống nhất chỉ chỉnh phần Kho Chính.
3. **Không thêm KPI** đếm theo loại vật tư.
4. **Không tự đồng bộ** 2 bản sao `DM_VatTu` giữa 2 file — thao tác thủ công của bệnh viện.
5. **Không đổi nguồn** phân loại của bảng Kho Lẻ, **không** dùng `XuatKho!F` làm fallback.
6. **Không** thay đổi cấu trúc sheet `TongHop`/`NhapKho`/`XuatKho` và **không** sửa sheet Google.
7. **Không** thêm tab/range cho các phân hệ khác (Thầu, HCXN) và **không** đổi quyền theo phân hệ.
8. **Không** sửa ADR hay tạo ADR mới — thay đổi này nằm trong kiến trúc đã chốt (ADR-0001, ADR-0002).
9. **Không** thay đổi mã của thủ tục xuất Excel (vẫn sinh ở frontend theo ADR-0002).

---

## Further Notes

### Đã cập nhật trước khi viết spec

- `PLAN_NGHIEP_VU.md`: §4.1 (nguồn `DM_VatTu` + quy tắc map + cảnh báo đồng bộ 2 bản + slot cấu hình), §4.4.2 (bộ lọc), §4.4.3 (xuất Excel), §5.2 (việc cần đối chiếu).
- `GLOSSARY.md`: cập nhật **Mã VT** (thêm `DM_VatTu` vào danh sách khóa liên kết) và thêm mới **Loại vật tư** (định nghĩa chung cho cả 2 kho, nêu rõ 2 nguồn dữ liệu và 2 cách hiển thị khi thiếu dữ liệu).

### Rủi ro cần đặc biệt chú ý khi triển khai

- **Tương thích ngược cấu hình** (quyết định 18) là rủi ro **phá huỷ cấu hình thật của bệnh viện** nếu làm sai: cấu hình đã lưu trong KV không có trường mới → validate fail → adapter đọc trả về rỗng → hệ thống rơi về giá trị mặc định môi trường với ID spreadsheet **rỗng** → mất toàn bộ cấu hình. Seam 3 chốt đúng cái này.
- **Helper resolve header hiện tại fallback âm thầm về index** → đọc nhầm cột mà không báo lỗi. Với tab danh mục mới, cần hành resolve **không fallback** (quyết định 9). Đây là lý do không tái dùng nguyên xi helper hiện tại cho tab mới.

### Việc cần đối chiếu với sheet thật (chưa làm được vì không đọc trực tiếp được Google Sheet)

1. Tên cột khóa chính xác trong `DM_VatTu` (đã xác nhận mã vật tư **trùng khớp** với `TongHop!A`, nhưng cần đúng chữ để viết danh sách alias).
2. Tên cột `K` — đã xác nhận là `Loại vật tư`.
3. Dải ô mặc định: chọn đủ rộng để chứa cột khóa và cột `K`; nếu bệnh viện thêm cột nằm giữa thì cần nới dải (cấu hình được ở `/settings`).
4. Tỷ lệ mã của `TongHop` có khớp trong `DM_VatTu` — các mã không khớp sẽ hiện `-`; cần số liệu thật để biết tỷ lệ này.

### Rủi ro vận hành cần bàn giao cho bệnh viện

`DM_VatTu` có **hai bản** (file kho lẻ = gốc, file kho chính = bản sao đã thêm cột `K`). Khi bệnh viện thêm/sửa danh mục vật tư ở bản gốc, **phải copy sang bản trong file kho chính**, nếu không bảng Kho Chính sẽ hiển thị phân loại cũ. Điều này đã được ghi trong `PLAN_NGHIEP_VU.md` §4.1 — nên gửi kèm cho đầu mối vật tư của bệnh viện.

### Cân nhắc (không làm trong spec này)

- Nếu muốn người dùng thấy **báo động "không tải được danh mục"** ngay trên màn hình (thay vì chỉ có log phía server), cần một trạng thái mới trong hợp đồng API — tách thành spec riêng.
- Nếu lâu lắm `DM_VatTu` chưa được copy đồng bộ sang file kho chính, có thể cân nhắc đọc bản gốc ở file kho lẻ — nhưng điều đó phá vỡ quyết định "1 lần batchGet, không cần quyền chéo" và làm màn hình phụ thuộc file kho lẻ. Không chọn.
