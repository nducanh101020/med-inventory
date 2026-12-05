# 02: Màn hình `/settings` bằng shadcn UI & đồng bộ cache quyền

**What to build:** Bổ sung màn hình **Cấu hình Sheet** (`/settings`) dùng các component shadcn sẵn có trong `med-ui/components/ui/` để mọi user đã đăng nhập có thể xem Link/ID Google Sheet, sửa từng cặp `Tên tab` + `Từ ô` + `Đến ô` cho 3 module (`Kho Lẻ`, `Kho Chính`, `Thầu & Tiếp Liệu`), chọn `Ngày tổng hợp` (`YYYY-MM-DD`), tra cứu các ngưỡng nghiệp vụ tham khảo chỉ đọc, và lưu / khôi phục mặc định kèm tự động đồng bộ lại cache SWR và trạng thái quyền trên sidebar.

**Blocked by:** 01 (`01: SheetConfigService trên Cloudflare KV + Nest Cache & API /settings/sheets`)

**Status:** ready-for-agent

- [ ] Thêm mục điều hướng **Cấu hình Sheet** (`/settings`, không khóa theo `permissionKey`) vào `med-ui/lib/nav/screens.ts` / `med-ui/components/app-sidebar.tsx` và giữ nguyên static export (`output: 'export'`).
- [ ] Triển khai `med-ui/services/settings.service.ts` (`getSheetSettings`, `updateSheetSettings`, `resetSheetSettings`), types trong `med-ui/services/types.ts`, và SWR hook `med-ui/hooks/use-sheet-settings.ts`.
- [ ] Dựng `med-ui/app/(protected)/settings/page.tsx` bằng shadcn (`Card`, `Tabs`, `Input`, `Label`, `Badge`, `Button`, `Skeleton`, `sonner` toast) gồm: header trạng thái nguồn (`KV` / `Mặc định hệ thống`) + nút `Khôi phục mặc định` / `Lưu cấu hình`, Card `Ngày tổng hợp` (`Input type="date"`), Card `Tabs` 3 module với input Link/ID Sheet + tách `Tên tab` / `Từ ô` / `Đến ô` có inline validation (cột đầu `A`, không rỗng), và Card `Quy tắc & Ngưỡng tham khảo` chỉ đọc.
- [ ] Sau khi `Lưu cấu hình` hoặc `Khôi phục mặc định` thành công: hiện `toast.success`, xóa sạch cache SWR các màn kho/thầu (`mutate(() => true, undefined, { revalidate: false })`), và gọi `refreshPermissions()` (`/auth/me?refresh=true`) để sidebar cập nhật ngay trạng thái quyền của bộ link mới.
- [ ] Kiểm thử bằng RTL + `fetch` stub (`app/(protected)/settings/page.spec.tsx`: render cấu hình, validate range sai, gửi `PUT` kèm URL + `summaryDate` + range, reset `DELETE`, kiểm tra `refreshPermissions`), đồng thời pass `npm test`, `npm run lint`, `npm run typecheck`, và `npm run build` (tạo ra `out/settings.html`).
