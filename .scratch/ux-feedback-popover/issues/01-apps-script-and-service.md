# Ticket 01: Env config & Feedback service

## Phạm vi
- Thêm `NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL` vào `med-ui/lib/env.ts` (`getClientEnv()`, `requireFeedbackWebhookUrl()`) và `med-ui/.env.example`.
- Tạo `med-ui/services/feedback.service.ts` với:
  - `buildDeviceMeta()`: tổng hợp viewport + platform/browser rút gọn.
  - `formatFeedbackScreen(pathname)`: kết hợp `getScreenTitleByPathname(pathname)` và `pathname`.
  - `formatFeedbackUser(user)`: định dạng `name <email>` hoặc fallback.
  - `submitUxFeedback(payload)`: validate `note` (`5..1000` ký tự), gửi `POST` với `Content-Type: text/plain;charset=utf-8`, parse JSON `{ ok, error }` nếu đọc được.

## Kiểm thử
- Unit test trong `med-ui/services/feedback.service.spec.ts` kiểm tra validation độ dài `note`, thiếu env URL, format payload và xử lý lỗi mạng/API.
