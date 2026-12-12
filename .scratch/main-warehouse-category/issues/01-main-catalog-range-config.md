# 01: Cấu hình được range tab danh mục `DM_VatTu` cho Kho Chính

**What to build:** Trong nhóm **Kho Chính** của màn hình cấu hình, quản trị viên được xem và sửa **range của tab danh mục `DM_VatTu`** (tên tab + dải ô bắt đầu ở cột `A`), cạnh 3 range `TongHop` / `NhapKho` / `XuatKho` đang có. Hệ thống phải đọc danh mục vật tư theo đúng range đang cấu hình, và **mọi cấu hình đã lưu từ trước** (chưa có ô mới) phải tiếp tục dùng được bình thường — không được coi là hỏng và không được làm mất cấu hình sheet đang áp dụng của bệnh viện.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Có một range mặc định cho tab `DM_VatTu` (dải ô bắt đầu ở cột `A`, phủ đủ cột khóa và cột `K`), được dùng khi chưa có cấu hình.
- [ ] Cấu hình Kho Chính có thêm **một ô range**; API cấu hình trả về ô này cùng các ô hiện có.
- [ ] **Tương thích ngược (bắt buộc):** cấu hình đã lưu từ trước — chưa có ô range mới — vẫn đọc được và **không bị coi là hỏng**. Hệ thống không được rơi về giá trị mặc định môi trường (các ID spreadsheet mặc định đang rỗng), vì rơi về đó nghĩa là **mất toàn bộ cấu hình sheet của bệnh viện**.
- [ ] Khi ô range mới chưa có trong cấu hình, giá trị trả về là **range mặc định** của tab `DM_VatTu`.
- [ ] Payload cập nhật cấu hình **thiếu** ô range mới bị từ chối; payload đủ ô mới được lưu bền và trả về đúng giá trị vừa lưu.
- [ ] Màn hình cấu hình hiển thị ô nhập range tab danh mục trong nhóm Kho Chính, cạnh 3 range hiện có, và **gửi kèm** giá trị khi lưu.
- [ ] Mở lại màn hình cấu hình thì thấy đúng range đang áp dụng (kể cả khi đang là range mặc định vì chưa cấu hình).
- [ ] Giữ nguyên hành vi hiện có của 3 range Kho Chính và các nhóm cấu hình khác (không phá vỡ cấu hình đang chạy).
- [ ] Test: cấu hình cũ thiếu ô mới vẫn đọc được và trả về range mặc định; validate payload thiếu/đủ ô mới; màn hình cấu hình gửi kèm ô mới khi lưu.
