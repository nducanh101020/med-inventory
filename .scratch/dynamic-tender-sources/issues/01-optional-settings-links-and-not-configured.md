# 01: Nới lỏng ràng buộc file trên `/settings` & hỗ trợ trạng thái `NOT_CONFIGURED`

**What to build:** Cho phép quản trị viên truy cập trực tiếp `/settings` (vẫn giữ ẩn khỏi Sidebar) và bấm **Lưu cấu hình** thành công ngay cả khi để trống Link/ID Google Sheet của một hoặc nhiều phân hệ mặc định (`Kho Lẻ`, `Kho Chính`, `VTTH`, `HCXN`), không còn lỗi inline chặn nút Lưu; phía backend lưu `spreadsheetId` rỗng hợp lệ và để `/auth/me` cùng các màn hình tương ứng trả/hiển thị trạng thái `NOT_CONFIGURED` an toàn.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Schema cập nhật và lưu trữ KV ở backend chấp nhận chuỗi rỗng `""` cho trường Link/ID Google Sheet của tất cả các phân hệ mặc định (`retailWarehouse`, `mainWarehouse`, `tenders`, `chemicalTenders`), trong khi vẫn từ chối link sai định dạng hoặc range A1 không bắt đầu từ cột `A` khi có nhập giá trị.
- [x] Nếu phân hệ nào đang để trống Link/ID và có ô range để trống hoặc mặc định, backend và frontend fallback an toàn về range mặc định tương ứng thay vì làm hỏng việc lưu các phân hệ khác.
- [x] Khi `spreadsheetId` rỗng, `/auth/me` trả quyền `NOT_CONFIGURED` cho phân hệ đó và các API phân hệ liên quan (`Kho Lẻ`, `Kho Chính`, `VTTH`, `HCXN`, `Dashboard`) phản hồi trạng thái chưa cấu hình sạch sẽ mà không ném lỗi 500 hay làm sập các phân hệ đang bật.
- [x] Form `/settings` bỏ kiểm tra bắt buộc nhập Link/ID đối với `Kho Lẻ`, `Kho Chính`, `VTTH`, `HCXN`; không hiển thị lỗi inline chặn submit khi để trống một hoặc nhiều file, và giữ nguyên `/settings` ở trạng thái ẩn khỏi Sidebar.
- [x] Tests ở cả tầng schema/service backend và component `/settings` xác minh lưu thành công khi để trống từng phần hoặc tất cả Link/ID mặc định, đồng thời giữ nguyên cấu hình KV cũ tương thích ngược.

## Comments

- Đã hoàn tất tại commit `97f8a39` và refactor hậu code-review tại `80ffe70` (`createModuleSheetUpdateSchema`, `StatusCardWithBackLink`).
- Backend `updateSheetSettingsSchema` và `storedSheetConfigSchema` chấp nhận `""` cho cả `retailWarehouse`, `mainWarehouse`, `tenders`, `chemicalTenders`, fallback range mặc định khi unconfigured; các service `retail-warehouse`, `main-warehouse`, `tenders` trả `status: 'NOT_CONFIGURED'` sạch thay vì ném 503.
- Frontend `/settings` bỏ kiểm tra bắt buộc URL/ID; giữ `/settings` ẩn khỏi Sidebar (`hidden: true`); `NotConfiguredCard` và badge `"Chưa cấu hình"` trên `/dashboard` xử lý trạng thái chưa cấu hình.
