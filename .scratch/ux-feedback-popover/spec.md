# Spec: UX Feedback Popover Morph (`ux-feedback-popover`)

## 1. Mục tiêu
Cho phép nhân viên kho gửi góp ý UX trực tiếp từ bất kỳ màn hình nào trong `med-ui` bằng **Popover Morph** (nút nổi góc dưới phải morph mượt thành form nhập liệu), tự động đính kèm màn hình hiện tại, thông tin người dùng đang đăng nhập và metadata thiết bị, rồi ghi nối vào cuối một Google Sheet có sẵn thông qua **Google Apps Script Web App**.

## 2. Kiến trúc & Luồng dữ liệu
1. **Frontend (`med-ui`):**
   - Hiển thị `FeedbackPopoverMorph` trong `app/(protected)/layout.tsx` (chỉ hiển thị sau khi đăng nhập).
   - Tự động lấy:
     - `Screen`: `getScreenTitleByPathname(pathname)` + `pathname` (VD: `Quản Lý Kho Chính (/main-warehouse)`).
     - `User`: từ `useAuthMe()` (`name <email>` hoặc `email`, fallback `Chưa xác định`).
     - `Meta`: `<width>x<height> · <platform/browser>` rút gọn từ `window.innerWidth`, `window.innerHeight`, `navigator.userAgent`.
     - `Note`: nội dung người dùng nhập (bắt buộc `5..1000` ký tự sau `.trim()`).
     - `Timestamp`: ISO-8601 (`new Date().toISOString()`) hoặc Apps Script sinh khi nhận.
   - Gửi `POST` tới `NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL` với `Content-Type: text/plain;charset=utf-8` (tránh CORS preflight trên Google Apps Script Web App).
2. **Google Apps Script Web App (`doPost`):**
   - Gắn trực tiếp vào Google Sheet Feedback.
   - Tự kiểm tra dòng 1: nếu sheet trống (`getLastRow() === 0`), tự chèn header `['Timestamp', 'Screen', 'User', 'Note', 'Meta']`.
   - Kiểm tra `Note` hợp lệ, dùng `sheet.appendRow(...)` để nối vào dòng cuối và trả JSON `{ ok: true }`.

## 3. Schema Google Sheet (5 cột Tiếng Anh)
| Cột | Tên cột | Ví dụ |
| --- | --- | --- |
| A | `Timestamp` | `2026-12-07 01:35:00` |
| B | `Screen` | `Quản Lý Kho Chính (/main-warehouse) · Vùng: Bảng dữ liệu` |
| C | `User` | `Nguyễn Văn A` |
| D | `Note` | `Bảng tồn kho chữ hơi sát khi thu nhỏ màn hình` |
| E | `Status` | Dropdown `Doing` / `Done` (mặc định `Doing`) |

## 4. Code Google Apps Script (`Code.gs`)
```javascript
const HEADERS = ['Timestamp', 'Screen', 'User', 'Note', 'Status'];
const STATUS_OPTIONS = ['Doing', 'Done'];

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);

    const note = String(payload.note || '').trim();
    if (note.length < 5 || note.length > 1000) {
      return jsonResponse({ ok: false, error: 'Note must be between 5 and 1000 characters.' });
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
    }

    const timestamp = payload.timestamp
      ? Utilities.formatDate(new Date(payload.timestamp), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss')
      : Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');

    sheet.appendRow([
      timestamp,
      String(payload.screen || ''),
      String(payload.user || ''),
      note,
      'Doing',
    ]);

    const lastRow = sheet.getLastRow();
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(STATUS_OPTIONS, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(lastRow, 5).setDataValidation(statusRule);

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
```

## 5. Yêu cầu UI/UX & Accessibility
- Nút trigger nổi ở góc dưới bên phải (`fixed right-5 bottom-5 z-40`), không che khuất nội dung chính.
- Dùng `motion` (`MotionConfig reducedMotion="user"`, `layoutId` cho container + tiêu đề) để morph mượt giữa nút pill *"Góp ý UX"* và thẻ form Popover.
- Đóng được bằng phím `Escape` hoặc click ra ngoài vùng Popover; gửi nhanh bằng `Ctrl/Cmd + Enter`.
- Hiển thị badge *"Đang ở: `<Tên màn hình>`"*, đếm ký tự `Note`, trạng thái loading, báo lỗi rõ ràng nếu thiếu `NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL` hoặc gửi thất bại.
