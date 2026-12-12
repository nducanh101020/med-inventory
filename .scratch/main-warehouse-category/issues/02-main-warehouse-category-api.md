# 02: API Kho Chính trả về "Loại vật tư" cho từng Mã VT

**What to build:** API bảng Kho Chính trả kèm **Loại vật tư** cho từng mã vật tư, lấy từ tab danh mục `DM_VatTu` (cột `K`) trong **cùng spreadsheet kho chính**, nối vào từng dòng theo **Mã VT** (đã chuẩn hoá `.trim().toUpperCase()`). Toàn bộ dữ liệu Kho Chính vẫn được đọc bằng **một lần đọc sheet duy nhất** (tổng hợp + nhập kho + xuất kho + danh mục) — không đọc chéo sang file kho lẻ, không phát sinh yêu cầu quyền Drive mới.

**Blocked by:** 01 — Cấu hình được range tab danh mục `DM_VatTu` cho Kho Chính

**Status:** resolved

- [x] Đọc danh mục từ tab `DM_VatTu` theo **range đang cấu hình**; **tự dò dòng header** (không hardcode vị trí dòng) và nhận các biến thể tên cột khóa (`Mã VT` / `ID VT` / `Mã vật tư`) cùng cột loại (`Loại vật tư` / `Loại vật tư, hóa chất`).
- [x] **Không bao giờ đọc nhầm cột khác:** khi không tìm thấy cột bắt buộc thì không rơi về vị trí cột mặc định, ghi **cảnh báo rõ ràng** (tên tab + tên cột không tìm thấy) và coi danh mục là rỗng — **màn hình Kho Chính không được sập**.
- [x] Khóa nối được chuẩn hoá `.trim().toUpperCase()`, giữ nguyên dấu tiếng Việt và khoảng trắng trong mã (ví dụ `BỘ 001`).
- [x] **Trùng mã** trong danh mục → lấy **dòng đầu tiên**.
- [x] **Mã không có trong danh mục** → không có giá trị (rỗng), không fallback sang cột `Loại vật tư` của sheet lịch sử xuất kho.
- [x] Phản hồi bảng Kho Chính mang **trường loại vật tư** cho từng mã; không đổi tên/xoá trường cũ; **KPI giữ nguyên** (không thêm KPI theo loại vật tư).
- [x] **1 lần đọc sheet** gồm 4 range (tổng hợp, nhập kho, xuất kho, danh mục) — không tăng số lần gọi mạng so với hiện tại.
- [x] **Cache key** chứa range danh mục → đổi cấu hình range có hiệu lực; cache vẫn **theo từng người dùng**; `?refresh=true` vẫn ép đọc lại toàn bộ 4 tab.
- [x] Không đọc chéo sang file kho lẻ, không phát sinh yêu cầu quyền Drive mới.
- [x] Test tầng parse: dòng header có dòng tiêu đề phía trên; các biến thể tên cột; chuẩn hoá khóa (hoa/thường, khoảng trắng, dấu tiếng Việt); trùng mã → dòng đầu; mã không có trong danh mục; thiếu cột → danh mục rỗng chứ **không** đọc nhầm cột khác.
- [x] Test tầng service: đọc đúng 1 lần với 4 range; cache key chứa range danh mục; phản hồi có trường loại vật tư đã map đúng; `?refresh=true` ép đọc lại.

## Comments

Triển khai trên nhánh tích hợp `feat/main-warehouse-category`:

- Tầng parse (`4baf618`): `parseMainCatalog(grid, tabName?)` trả `{ catalog, warning }`; tự dò dòng header (khớp theo **tên cột khóa**, không phải ô đầu tiên); **không** dùng `resolveHeaderIndex` (helper này fallback về index → đọc nhầm cột); alias khoá `Mã VT`/`ID VT`/`Mã vật tư`, alias loại `Loại vật tư`/`Loại vật tư, hóa chất`; khoá chuẩn hoá bằng `normalizeCodeKey`; trùng mã → dòng đầu; ô trống → `''`.
- Tầng service (`6448a04`): snapshot có thêm `dmVatTuGrid`; **1 lần `fetchSheetRanges` với 4 range**; cache key `main:{id}:{summary}|{inbound}|{outbound}|{catalog}:{date}`; `resolveCatalog()` log `warning` rồi đi tiếp với danh mục rỗng; catalogue truyền vào cả `buildMainWarehouseDataset` lẫn `buildMainHistory` nên drill-down cũng có `category`.
- `MAIN_CATALOG_RANGE` được re-export từ module service, đúng convention mà `main-warehouse.service.spec.ts` đang import hằng.

Đã kiểm chứng bằng 4 bất biến hành vi sau khi merge: một lần đọc sheet 4 range · cache key chứa range danh mục · `category` **chỉ** từ catalogue (builder không nhận outbound grid nên không thể lấy nhầm từ `XuatKho!F` — có test mâu thuẫn trực tiếp: outbound ghi `Vật tư` còn catalogue ghi `Hóa chất` → item ra `Hóa chất`) · catalogue hỏng thì log warning và bảng vẫn phục vụ với `category: ''`.

**Hạn chế cần ticket riêng:** nếu range `DM_VatTu` cấu hình **sai cú pháp**, Google trả 400 cho **cả** `batchGet` → `BadGatewayException` → **cả màn hình Kho Chính 502**, chứ không chỉ cột trống. Range hợp lệ nhưng trỏ tab không tồn tại vẫn an toàn (grid rỗng → warning path). Cần dung sai theo range trong adapter, nhưng phải giữ nguyên quy tắc 1 lần đọc sheet.

User story 17 (báo ngay khi cột không tải được) **chưa** thoả ở tầng API — hợp đồng response chưa có trạng thái mới; hiện chỉ log phía server. Đã ghi trong mục "Cân nhắc" của spec, cần spec riêng.

### Vòng code-review (sau khi 3 ticket xong)

Review 2 trục phát hiện **user story 16 chưa thoả**: catalogue dùng chung 1 `batchGet` với 3 range cốt lõi, nên khi tab `DM_VatTu` bị đổi tên hoặc xoá, Google trả 400 cho **cả** request → adapter ném `BadGatewayException` → **cả màn hình Kho Chính 502**. Đã sửa: range danh mục trở thành **tuỳ chọn cho lần đọc** — bình thường vẫn **1 lần đọc 4 range**; nếu request 4 range lỗi thì log warning và **thử lại 1 lần với 3 range cốt lõi**, catalogue rỗng, màn hình vẫn phục vụ (mọi mã hiện `-`). Trạng thái `UNAUTHENTICATED` / `PERMISSION_DENIED` của adapter **không** bị nuốt (chúng là status trả về, không phải exception). `?refresh=true` sẽ đọc lại và tự phục hồi khi bệnh viện sửa lại tab.

Cùng vòng đó: warning giờ nêu **đúng tên tab đang cấu hình** (tính từ phần trước `!` của range), thay literal `15` bằng hằng `HEADER_SCAN_LIMIT`, và helper `createMemoryKv()` bị copy ở 2 file test được gom về 1 module dùng chung (`med-api/src/testing/memory-kv.ts`, nằm ngoài production build).

**Giữ nguyên có lý do (không sửa theo gợi ý review):** alias cột khóa chấp nhận cả `Mã VT` / `ID VT` / `Mã vật tư` — `ID VT` là **tên header trong sheet ngoại** được chấp nhận, không phải cách ta gọi khái niệm (`GLOSSARY.md` quy định `Mã VT` _Avoid_: `ID VT` cho phần **Kho Chính**); bỏ alias này sẽ khiến cột âm thầm rỗng nếu bệnh viện đặt tên cột khác.
