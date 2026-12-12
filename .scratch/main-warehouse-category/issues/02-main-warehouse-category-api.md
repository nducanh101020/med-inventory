# 02: API Kho Chính trả về "Loại vật tư" cho từng Mã VT

**What to build:** API bảng Kho Chính trả kèm **Loại vật tư** cho từng mã vật tư, lấy từ tab danh mục `DM_VatTu` (cột `K`) trong **cùng spreadsheet kho chính**, nối vào từng dòng theo **Mã VT** (đã chuẩn hoá `.trim().toUpperCase()`). Toàn bộ dữ liệu Kho Chính vẫn được đọc bằng **một lần đọc sheet duy nhất** (tổng hợp + nhập kho + xuất kho + danh mục) — không đọc chéo sang file kho lẻ, không phát sinh yêu cầu quyền Drive mới.

**Blocked by:** 01 — Cấu hình được range tab danh mục `DM_VatTu` cho Kho Chính

**Status:** ready-for-agent

- [ ] Đọc danh mục từ tab `DM_VatTu` theo **range đang cấu hình**; **tự dò dòng header** (không hardcode vị trí dòng) và nhận các biến thể tên cột khóa (`Mã VT` / `ID VT` / `Mã vật tư`) cùng cột loại (`Loại vật tư` / `Loại vật tư, hóa chất`).
- [ ] **Không bao giờ đọc nhầm cột khác:** khi không tìm thấy cột bắt buộc thì không rơi về vị trí cột mặc định, ghi **cảnh báo rõ ràng** (tên tab + tên cột không tìm thấy) và coi danh mục là rỗng — **màn hình Kho Chính không được sập**.
- [ ] Khóa nối được chuẩn hoá `.trim().toUpperCase()`, giữ nguyên dấu tiếng Việt và khoảng trắng trong mã (ví dụ `BỘ 001`).
- [ ] **Trùng mã** trong danh mục → lấy **dòng đầu tiên**.
- [ ] **Mã không có trong danh mục** → không có giá trị (rỗng), không fallback sang cột `Loại vật tư` của sheet lịch sử xuất kho.
- [ ] Phản hồi bảng Kho Chính mang **trường loại vật tư** cho từng mã; không đổi tên/xoá trường cũ; **KPI giữ nguyên** (không thêm KPI theo loại vật tư).
- [ ] **1 lần đọc sheet** gồm 4 range (tổng hợp, nhập kho, xuất kho, danh mục) — không tăng số lần gọi mạng so với hiện tại.
- [ ] **Cache key** chứa range danh mục → đổi cấu hình range có hiệu lực; cache vẫn **theo từng người dùng**; `?refresh=true` vẫn ép đọc lại toàn bộ 4 tab.
- [ ] Không đọc chéo sang file kho lẻ, không phát sinh yêu cầu quyền Drive mới.
- [ ] Test tầng parse: dòng header có dòng tiêu đề phía trên; các biến thể tên cột; chuẩn hoá khóa (hoa/thường, khoảng trắng, dấu tiếng Việt); trùng mã → dòng đầu; mã không có trong danh mục; thiếu cột → danh mục rỗng chứ **không** đọc nhầm cột khác.
- [ ] Test tầng service: đọc đúng 1 lần với 4 range; cache key chứa range danh mục; phản hồi có trường loại vật tư đã map đúng; `?refresh=true` ép đọc lại.
