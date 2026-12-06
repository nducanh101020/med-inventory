# Ticket 02: Component `FeedbackPopoverMorph`

## Phạm vi
- Cài `motion` trong `med-ui/package.json`.
- Tạo `med-ui/components/shared/feedback-popover-morph.tsx` dùng `motion/react` (`AnimatePresence`, `MotionConfig reducedMotion="user"`, `layoutId`).
- Bao gồm:
  - Trigger pill button *"Góp ý UX"* với icon `MessageSquarePlusIcon`.
  - Expanded card với tiêu đề, nút đóng (`XIcon`), badge màn hình hiện tại, textarea `Note` (auto-focus khi mở, hỗ trợ `Ctrl/Cmd + Enter`), đếm ký tự, nút Gửi (`SendIcon` / loading state).
  - Đóng khi nhấn `Escape` hoặc click ra ngoài.
  - Toast thông báo thành công / lỗi qua `sonner` và reset form khi gửi xong.
