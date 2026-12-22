# 02: Quản trị `Nguồn Thầu mở rộng` trong `/settings`, quyền `/auth/me` & màn xem tập trung `/tenders/list`

**What to build:** Cho phép quản trị viên khai báo thêm, sửa, xóa và ghim lên Sidebar các nguồn Google Spreadsheet gói thầu tương đương `VTTH` / `HCXN` (`tenderSources`) ngay trong `/settings`; tự động kiểm tra quyền Google Sheets của từng nguồn mới qua `/auth/me`; giữ nguyên hai mục `VTTH` và `HCXN` cùng mục **`Danh sách gói thầu`** (`/tenders/list`, chỉ xem và mở chi tiết) dưới nhóm **Thầu & Tiếp Liệu** trên Sidebar.

**Blocked by:** 01: Nới lỏng ràng buộc file trên `/settings` & hỗ trợ trạng thái `NOT_CONFIGURED`

**Status:** ready-for-agent

- [ ] Cấu hình backend bổ sung trường mảng tùy chọn `tenderSources` (`id`, `name`, `formatPreset` gồm `'vtth' | 'hcxn'`, `spreadsheetId`, `contractsRange`, `itemsRange`, `pinnedToSidebar`); dữ liệu KV cũ chưa có trường này vẫn đọc hợp lệ và mặc định trả về `tenderSources: []`.
- [ ] Khi cập nhật cấu hình với `tenderSources`, backend kiểm tra không trùng `id`, yêu cầu `name` và `spreadsheetId` hợp lệ cho từng nguồn mới thêm, chuẩn hóa range A1 bắt đầu từ cột `A`, và tự động xóa cache cấu hình sau khi lưu/reset.
- [ ] Phản hồi `/auth/me` giữ nguyên object `permissions` cũ và bổ sung mảng `tenderSources` kèm kết quả kiểm tra quyền song song (`granted` | `denied`) từ Google access token của user hiện tại; cache quyền phản ánh danh sách `spreadsheetId` của `tenderSources`.
- [ ] Giao diện `/settings` (vẫn ẩn khỏi Sidebar) bổ sung khu vực quản lý **`Nguồn Thầu mở rộng`** cho phép Thêm, Sửa, Xóa, bật/tắt `Ghim lên Sidebar`, tự gợi ý sẵn `contractsRange` và `itemsRange` mặc định khi chọn mẫu `VTTH` hoặc `HCXN`, và làm mới `/auth/me` sau khi lưu.
- [ ] Sidebar dưới nhóm **Thầu & Tiếp Liệu** hiển thị **`Danh sách gói thầu`** (`/tenders/list`), **`Vật tư tiêu hao (VTTH)`** (`/tenders`), **`Hóa chất xét nghiệm (HCXN)`** (`/tenders/chemicals`), nối tiếp các nguồn có `pinnedToSidebar === true` kèm biểu tượng khóa khi `denied`, và giữ `/settings` ẩn khỏi Sidebar.
- [ ] Màn hình `/tenders/list` hiển thị danh sách thống nhất gồm cả 2 nguồn mặc định (`VTTH`, `HCXN`) lẫn toàn bộ `tenderSources` (tên nguồn, mẫu định dạng, trạng thái quyền `Có quyền` / `Bị khóa` / `Chưa cấu hình`, link Google Sheet gốc, nút **Mở chi tiết** trỏ tới `/tenders`, `/tenders/chemicals`, hoặc `/tenders/custom?source=<id>`), hỗ trợ tìm kiếm/lọc và **không hiển thị nút Thêm / Sửa / Xóa**.
- [ ] Tests ở backend (`settings` & `auth`) và frontend (Sidebar, `/settings`, `/tenders/list`) pass đầy đủ.

## Comments
