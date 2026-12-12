# 01: Cấu hình được range tab danh mục `DM_VatTu` cho Kho Chính

**What to build:** Trong nhóm **Kho Chính** của màn hình cấu hình, quản trị viên được xem và sửa **range của tab danh mục `DM_VatTu`** (tên tab + dải ô bắt đầu ở cột `A`), cạnh 3 range `TongHop` / `NhapKho` / `XuatKho` đang có. Hệ thống phải đọc danh mục vật tư theo đúng range đang cấu hình, và **mọi cấu hình đã lưu từ trước** (chưa có ô mới) phải tiếp tục dùng được bình thường — không được coi là hỏng và không được làm mất cấu hình sheet đang áp dụng của bệnh viện.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Có một range mặc định cho tab `DM_VatTu` (dải ô bắt đầu ở cột `A`, phủ đủ cột khóa và cột `K`), được dùng khi chưa có cấu hình.
- [x] Cấu hình Kho Chính có thêm **một ô range**; API cấu hình trả về ô này cùng các ô hiện có.
- [x] **Tương thích ngược (bắt buộc):** cấu hình đã lưu từ trước — chưa có ô range mới — vẫn đọc được và **không bị coi là hỏng**. Hệ thống không được rơi về giá trị mặc định môi trường (các ID spreadsheet mặc định đang rỗng), vì rơi về đó nghĩa là **mất toàn bộ cấu hình sheet của bệnh viện**.
- [x] Khi ô range mới chưa có trong cấu hình, giá trị trả về là **range mặc định** của tab `DM_VatTu`.
- [x] Payload cập nhật cấu hình **thiếu** ô range mới bị từ chối; payload đủ ô mới được lưu bền và trả về đúng giá trị vừa lưu.
- [x] Màn hình cấu hình hiển thị ô nhập range tab danh mục trong nhóm Kho Chính, cạnh 3 range hiện có, và **gửi kèm** giá trị khi lưu.
- [x] Mở lại màn hình cấu hình thì thấy đúng range đang áp dụng (kể cả khi đang là range mặc định vì chưa cấu hình).
- [x] Giữ nguyên hành vi hiện có của 3 range Kho Chính và các nhóm cấu hình khác (không phá vỡ cấu hình đang chạy).
- [x] Test: cấu hình cũ thiếu ô mới vẫn đọc được và trả về range mặc định; validate payload thiếu/đủ ô mới; màn hình cấu hình gửi kèm ô mới khi lưu.

## Comments

Triển khai trên nhánh tích hợp `feat/main-warehouse-category`:

- `med-api` (`c85772b`): hằng `MAIN_CATALOG_RANGE = 'DM_VatTu!A1:K'`; `StoredSheetConfig.sheets.mainWarehouse.catalogRange` **tuỳ chọn**; schema đọc `catalogRange` **tuỳ chọn** (schema cập nhật **bắt buộc**, trong khối `.strict()`); service lưu `catalogRange` và trả về range hiệu hành với fallback về hằng.
- `med-ui` (`63a6c53`): `SheetSettingsResponse...catalogRange?` **tuỳ chọn**; `UpdateSheetSettingsPayload...catalogRange` **bắt buộc**; ô nhập range `DM_VatTu` trong tab Kho Chính (`mainCatalog`, fallback `DM_VatTu!A1:K`).

Rủi ro tương thích ngược đã được khoá bằng test: schema đọc phải giữ khoá **tuỳ chọn**, vì adapter KV trả về `null` cho **toàn bộ** cấu hình khi validate fail → hệ thống rơi về ID spreadsheet rỗng trong env → mất cấu hình của bệnh viện.

Ngoài phạm vi, đã ghi nhận: `npm run test:e2e` của `med-api` đang đỏ 3 test **có sẵn từ trước** (2 test do sheet `chemicalTenders` thêm ở `46f1fb2` làm lệch kỳ vọng, 1 test do `exhaustionAlertQty`/`exhaustionAlertStatus` bị xoá ở commit đó). Cần một ticket riêng.
