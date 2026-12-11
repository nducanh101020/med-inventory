# Ticket 02: `med-ui` — Sub-menu Sidebar, `/settings` & `/dashboard` cho HCXN

## Phạm vi
- Cập nhật `med-ui/lib/nav/screens.ts`, `NavMain`, `AppSidebar` dùng `SidebarMenuSub` dưới **Thầu & Tiếp Liệu**:
  - `Vật tư tiêu hao (VTTH)` → `/tenders`
  - `Hóa chất xét nghiệm (HCXN)` → `/tenders/chemicals`
- Cập nhật `services/types.ts`, `settings-config.ts`, `settings/page.tsx` thêm tab **Hóa chất XN (HCXN)**.
- Cập nhật `dashboard/page.tsx` hiển thị trạng thái quyền & tóm tắt HCXN.

## Kiểm thử (TDD seams)
- `auth-gate.spec.tsx` / sidebar test xác nhận sub-menu render 2 link con và khóa đúng quyền.
- `settings/page.spec.tsx` xác nhận tab HCXN lưu/reset đúng payload.
