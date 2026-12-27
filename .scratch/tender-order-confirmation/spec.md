# Specification: Xác nhận gọi hàng trực tiếp lên Google Sheets (`tender-order-confirmation`)

**Status:** ready-for-agent
**Target Area:** `med-api` (modules `sheets`, `settings`, `tenders`) & `med-ui` (màn hình `/tenders`, `/tenders/chemicals`, `/settings`, `lib/auth`)
**References:** `GLOSSARY.md`, `docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md`, `docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md`

---

## Problem Statement

Hiện tại trên hai màn hình **Quản lý Thầu & Tiếp liệu** (`/tenders` — VTTH) và **Hóa chất xét nghiệm** (`/tenders/chemicals` — HCXN), nhân viên chọn danh mục, nhập **SL đề xuất**, rồi bấm xuất file Excel để gửi gọi giao hàng.

Sau khi xuất Excel, nhân viên **vẫn phải mở một file Google Sheet khác để nhập tay lại toàn bộ các dòng vừa gọi hàng** nhằm lưu vết xác nhận. Quy trình nhập liệu 2 lần này:
- **Không giảm thao tác nhập liệu**, thậm chí tốn thêm thời gian đối chiếu từng mã giữa Excel và Google Sheet.
- **Dễ sai lệch số lượng** hoặc bỏ sót dòng khi gọi nhiều mã cùng lúc.

---

## Solution

Bổ sung luồng **Xác nhận gọi hàng trực tiếp lên Google Sheets** theo mô hình **Append-only Log** (ghi nối dòng mới vào tab nhật ký xác nhận), dùng chung cho cả **VTTH (`/tenders`)** và **HCXN (`/tenders/chemicals`)**:

1. **Cấu hình Sheet đích tại `/settings`:** Cho phép cấu hình **Link/ID Google Sheet** và **Tên tab / vùng ghi nhận** (ví dụ `XacNhanGoiHang!A:N`) dùng cho nhật ký xác nhận gọi hàng.
2. **Tách rõ "Xuất Excel nháp" và "Xác nhận gọi hàng":**
   - Giữ nút **Xuất Excel nháp** (chỉ tải `.xlsx`, không ghi lên Google Sheet).
   - Thêm nút **Xác nhận gọi hàng**: mở modal xem lại danh sách đã chọn, nhập ghi chú chung (tùy chọn), tự sinh **Mã phiếu** duy nhất (chống bấm đúp/trùng lặp). Khi xác nhận, hệ thống ghi nối các dòng vào tab đích qua Google Sheets API (`spreadsheets.values.append`) và tải file Excel xác nhận kèm Mã phiếu.
3. **Xin quyền ghi Google Sheets theo nhu cầu (Incremental OAuth Scope):**
   - Đăng nhập (`/login`) giữ nguyên scope tối thiểu `https://www.googleapis.com/auth/spreadsheets.readonly` để người chỉ xem không bị hỏi quyền ghi.
   - Chỉ khi người dùng bấm **Xác nhận gọi hàng** lần đầu (nếu token hiện tại chưa có quyền ghi), UI gọi Google GIS xin bổ sung scope `https://www.googleapis.com/auth/spreadsheets`, rồi thực thi ghi nối dòng bằng chính tài khoản Google của người dùng (tôn trọng ACL trên từng file Google Sheet).

---

## User Stories

1. As a cán bộ thầu / tiếp liệu, I want bấm **Xác nhận gọi hàng** để ghi thẳng các dòng đã nhập SL đề xuất lên Google Sheet và tải Excel xác nhận trong 1 thao tác, so that tôi không phải nhập tay lại vào Google Sheet nữa.
2. As a cán bộ thầu, I want vẫn có nút **Xuất Excel nháp** chỉ tải file mà không ghi Sheet, so that tôi có thể xuất nháp để kiểm tra/trao đổi trước khi chốt gọi hàng.
3. As a cán bộ thầu, I want hệ thống tự mở bảng xem lại và sinh **Mã phiếu** trước khi ghi, so that tôi kiểm tra được tổng tiền/số dòng và không bị ghi trùng nếu lỡ bấm nhầm hai lần.
4. As a cán bộ thầu, I want tính năng hoạt động giống nhau trên cả **VTTH (`/tenders`)** và **Hóa chất XN (`/tenders/chemicals`)**, kèm cột phân biệt nhóm và **Tên thương mại** (đối với HCXN), so that mọi đề xuất gọi hàng đều đổ về cùng một luồng chuẩn.
5. As a người chỉ xem báo cáo, I want màn hình đăng nhập vẫn chỉ xin quyền **đọc** (`spreadsheets.readonly`), so that tôi không phải cấp quyền chỉnh sửa khi không có nhu cầu ghi dữ liệu.
6. As a người có quyền chỉnh sửa file xác nhận, I want được xin thêm quyền ghi ngay lúc bấm **Xác nhận gọi hàng** nếu token hiện tại chưa có scope ghi, so that không phải đăng xuất rồi đăng nhập lại.
7. As a quản trị viên, I want cấu hình được **Link Google Sheet** và **Tên tab xác nhận** trong `/settings`, so that bệnh viện có thể trỏ tới file/tab nhật ký mới mà không cần sửa code.
8. As a người quản lý dữ liệu Google Sheet, I want hệ thống **chỉ ghi nối dòng mới (append)** vào tab nhật ký thay vì sửa đè ô trên bảng chính, so that không bao giờ làm hỏng công thức (`SUMIF`/`QUERY`) hay xung đột khi nhiều người cùng xem/sửa.

---

## Implementation Decisions

### 1. Mô hình ghi nối dòng & Cấu trúc cột (Append-only Log)

1. **Không sửa đè tại chỗ:** Hệ thống chỉ gọi `spreadsheets.values.append` (`valueInputOption=USER_ENTERED`, `insertDataOption=INSERT_ROWS`) vào tab nhật ký đã cấu hình.
2. **Thứ tự 14 cột mỗi dòng ghi nối (`A:N`):**
   1. `Mã phiếu` (ví dụ `GH-YYYYMMDD-HHMMSS-XXXX`, giống nhau cho mọi dòng trong cùng 1 lần xác nhận)
   2. `Ngày giờ xác nhận` (theo giờ VN `YYYY-MM-DD HH:mm:ss`)
   3. `Phân nhóm` (`VTTH` hoặc `HCXN`)
   4. `Phần / Gói` (`partCode` hoặc `partTitle`)
   5. `Mã` (`code`)
   6. `Tên danh mục` (`description`)
   7. `Tên thương mại` (`tradeName`, `-` nếu VTTH không có)
   8. `ĐVT` (`unit`)
   9. `SL đề xuất` (`proposedQty`)
   10. `Đơn giá` (`unitPriceVnd`)
   11. `Thành tiền` (`unitPriceVnd * proposedQty`)
   12. `Nhà cung cấp` (`supplier`)
   13. `Người xác nhận` (email/tên tài khoản Google đang đăng nhập, lấy từ token/userinfo phía server hoặc claim đã xác thực)
   14. `Ghi chú` (ghi chú chung của phiếu từ modal xác nhận)
3. **Tự động thêm dòng tiêu đề (nếu tab trống):** Nếu hàng 1 của tab đích chưa có dữ liệu, backend ghi dòng tiêu đề trước khi append dữ liệu (hoặc ghi kèm trong một lần kiểm tra đầu tiên).

### 2. Backend (`med-api`)

4. **Mở rộng `SheetFeedPort` & `GoogleSheetsFeedAdapter`:**
   - Thêm method `appendValues({ accessToken, spreadsheetId, range, values })` gọi `POST https://sheets.googleapis.com/v4/spreadsheets/{spreadsheetId}/values/{encodedRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`.
   - Ánh xạ lỗi Google API nhất quán với chuẩn hiện có: `401` → `UNAUTHENTICATED`, `403` (bao gồm thiếu scope ghi hoặc không có quyền Edit trên file đích) → `PERMISSION_DENIED` kèm thông báo phân biệt rõ "thiếu quyền ghi (scope)" và "tài khoản Google chưa được cấp quyền Chỉnh sửa file đích".
5. **Cấu hình tại `settings`:**
   - Thêm cặp cấu hình tùy chọn (optional, không phá cấu hình cũ đã lưu):
     - `orderConfirmationSpreadsheetId` (nhập từ Link hoặc ID Google Sheet)
     - `orderConfirmationRange` (mặc định `XacNhanGoiHang!A:N`)
   - Lưu ý: nếu chưa cấu hình `orderConfirmationSpreadsheetId`, endpoint xác nhận trả về lỗi cấu hình rõ ràng (`400 Bad Request` / `CONFIRMATION_SHEET_NOT_CONFIGURED`) để UI nhắc vào `/settings`.
6. **Endpoint mới trong `tenders` module:**
   - `POST /api/v1/tenders/confirm-order` (dùng chung cho cả `category: 'VTTH' | 'HCXN'`).
   - Validate payload bằng Zod/StandardSchema: `category`, `orderCode` (Mã phiếu), `note` (optional), `items` (mảng tối thiểu 1 item với `proposedQty > 0`, không vượt quá `remainingQty` nếu có).
   - Chống trùng đơn giản (idempotency): kiểm tra trùng `orderCode` hoặc cache ngắn hạn theo `(userEmail, orderCode)` trong `SheetCachePort` (ví dụ TTL 5 phút) để chặn double-click gửi 2 lần cùng `orderCode`.

### 3. OAuth Incremental Scope (`med-ui/lib/auth`)

7. **Giữ nguyên `GOOGLE_REQUIRED_SCOPES` khi đăng nhập:** vẫn là `['https://www.googleapis.com/auth/spreadsheets.readonly']`.
8. **Thêm hàm `requestGoogleWriteScope()` trong `gis-client.ts`:**
   - Kiểm tra `oauth2.hasGrantedAllScopes(tokenResponse, 'https://www.googleapis.com/auth/spreadsheets')` hoặc lưu trạng thái scope hiện tại trong session/auth context.
   - Khi người dùng bấm **Xác nhận gọi hàng** mà chưa có scope `spreadsheets`, gọi `requestAccessToken({ prompt: 'consent', scope: '...spreadsheets' })` (incremental authorization của Google GIS) để cập nhật token mới có quyền ghi, không làm mất trạng thái đang nhập trên màn hình.

### 4. Frontend (`med-ui` — `/tenders`, `/tenders/chemicals`, `/settings`)

9. **Nút thao tác trên toolbar chọn đề xuất:**
   - Đổi tên nút hiện tại thành **Xuất Excel nháp** (hành vi giữ nguyên 100%).
   - Thêm nút chính **Xác nhận gọi hàng** (disabled khi chưa chọn dòng nào có `proposedQty > 0`).
10. **Modal xác nhận (`ConfirmOrderDialog`):**
    - Hiển thị: `Mã phiếu` (tự sinh khi mở modal), số lượng mặt hàng, tổng `Thành tiền đề xuất`, ô nhập `Ghi chú` (tùy chọn), và thông tin đích (tên tab cấu hình).
    - Nút **Ghi Sheet & Xuất Excel**: xin scope ghi nếu thiếu → gọi `POST /api/v1/tenders/confirm-order` → thành công thì tự động tải file `.xlsx` xác nhận (kèm cột `Mã phiếu`) và hiện toast thành công; giữ nguyên lựa chọn hoặc cho phép xóa lựa chọn sau khi xong.
    - Nếu thiếu cấu hình Sheet xác nhận (`CONFIRMATION_SHEET_NOT_CONFIGURED`) → hiện thông báo kèm link sang `/settings`.

---

## Out of Scope

- **Không** sửa đè trực tiếp các ô `Gọi hàng` / `Đã thực hiện` trên tab `Ban nhap thong tin VTTH` hay `Ban nhap thong tin HCXN` (tránh phá công thức). Nếu bệnh viện muốn tự động tổng hợp từ tab nhật ký `XacNhanGoiHang`, có thể đặt công thức `SUMIF` bên trong Google Sheet.
- **Không** dùng Service Account để ghi thay người dùng (giữ nguyên kiến trúc user-delegated OAuth trong ADR-0001).
- **Không** tự động đồng bộ lại cache của các màn hình khác ngay lập tức trừ khi người dùng bấm Làm mới (hoặc hết TTL).
