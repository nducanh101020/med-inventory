# Kế Hoạch & Đặc Tả Nghiệp Vụ — Hệ Thống Quản Lý Kho Y Tế (4 Màn Hình Dashboard)

> **Cấu trúc tài liệu:** Tệp này đóng vai trò **Mục lục điều hướng** để tránh phải đọc toàn bộ đặc tả của cả 4 màn hình cùng lúc. Đặc tả chi tiết từng màn hình nằm riêng trong [`docs/business/`](./docs/business/).  
> **Thuật ngữ chuẩn & Quyết định kiến trúc:** [`GLOSSARY.md`](./GLOSSARY.md) · [`SPEC.md`](./SPEC.md) · [`docs/adr/`](./docs/adr/)

---

## 1. Bản Đồ 4 Màn Hình Chính

| STT | Màn hình | Nguồn dữ liệu Google Sheets | Khóa liên kết chính | Tài liệu chi tiết | Trạng thái |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Dashboard Tổng Quan** (`/dashboard`) | `BAO_CAO_TOAN_VIEN`, `nhap_su_dung kho le` *(Kho Lẻ)* + `XuatKho` *(Kho Chính)* | `ID VT`, `Mã VT`, tên Khoa/Phòng chuẩn hóa | [`docs/business/01-dashboard-tong-quan.md`](./docs/business/01-dashboard-tong-quan.md) | **Đã chốt & triển khai** |
| 2 | **Quản Lý Kho Lẻ** (`/retail-warehouse`) | `XNT_KHOLE` (`A:Y`) + `nhap_su_dung_kho_le` (`D`, `H`, `I`, `K`, `P`) | `XNT_KHOLE!A` (`ID VT`) ↔ `nhap_su_dung_kho_le!D` | [`docs/business/02-quan-ly-kho-le.md`](./docs/business/02-quan-ly-kho-le.md) | **Đã chốt chi tiết** |
| 3 | **Quản Lý Kho Chính** (`/main-warehouse`) | `TongHop` (`A:K`), `NhapKho` (`A:L`), `XuatKho` (`A:L`), `DM_VatTu` (`K`) | `Mã VT` ↔ `NhapKho!E` / `XuatKho!D` / `DM_VatTu` *(chuẩn hóa `.trim().toUpperCase()`)* | [`docs/business/03-quan-ly-kho-chinh.md`](./docs/business/03-quan-ly-kho-chinh.md) | **Đã chốt chi tiết** |
| 4 | **Quản Lý Thầu & Tiếp Liệu** (`/tenders`, `/tenders/chemicals`) | `Quan ly xuat nhap VT -2026` (`VTTH`) & `Quan ly xuat nhap- HC - 2026` (`HCXN`) | `Mã` | [`docs/business/04-theo-doi-thau-tiep-lieu.md`](./docs/business/04-theo-doi-thau-tiep-lieu.md) | **Đã chốt chi tiết** *(chờ nguồn `Cảnh báo hết thầu` VTTH)* |

---

## 2. Quy Tắc Nghiệp Vụ Dùng Chung Xuyên Suốt

- **Định dạng số & tiền Việt Nam:** Parse mọi chuỗi có dấu chấm `.` ngăn cách hàng nghìn, dấu phẩy `,` thập phân, khoảng trắng thừa và ô gạch ngang (`  -   ` → `0`); khi hiển thị lên UI/KPI/báo cáo luôn ngăn cách hàng nghìn bởi **dấu chấm (`.`)** (VD: `2.089.681.950 đ`).
- **Chuẩn hóa mã liên kết & ngày tháng:** Trim khoảng trắng mọi mã/tên trước khi join; Kho Chính bắt buộc chuẩn hóa `.trim().toUpperCase()` khi nối giữa `TongHop`, `NhapKho`, `XuatKho`, `DM_VatTu`; ngày tháng parse theo chuẩn `DD/MM/YYYY` (các mốc năm `>= 2050` như `31/12/2050` xem là dài hạn/không áp dụng cảnh báo cận date).
- **Bảo toàn dữ liệu & định dạng Excel:** Không gộp làm mất dòng khi trùng tên vật tư hoặc khác lô; xuất `.xlsx` giữ `Mã` / `ĐVT` / `Số Lô` / `Mã Số Thuế` dạng Text để tránh mất số `0` đầu.
- **Quyền truy cập theo từng phân hệ:** Mỗi file Google Sheet kiểm tra quyền độc lập theo phiên người dùng ([ADR-0001](./docs/adr/0001-user-delegated-google-oauth-and-per-sheet-gating.md)); xuất Excel thực hiện phía trình duyệt ([ADR-0002](./docs/adr/0002-stateless-edge-cache-and-client-side-xlsx-export.md)).

---

## 3. Ánh Xạ Tham Chiếu Từ Phiên Bản Cũ & Tài Liệu Kỹ Thuật

Các mục tham chiếu cũ trong `.scratch/` tương ứng với các tệp mới như sau:
- **Mục 2 (`PLAN_NGHIEP_VU.md` §2.1–§2.5 & §5.4):** → [`docs/business/04-theo-doi-thau-tiep-lieu.md`](./docs/business/04-theo-doi-thau-tiep-lieu.md) (kèm phân hệ HCXN ở [`.scratch/hcxn-tenders/spec.md`](./.scratch/hcxn-tenders/spec.md))
- **Mục 3 (`PLAN_NGHIEP_VU.md` §3.1–§3.4 & §5.3):** → [`docs/business/02-quan-ly-kho-le.md`](./docs/business/02-quan-ly-kho-le.md)
- **Mục 4 (`PLAN_NGHIEP_VU.md` §4.1–§4.4 & §5.2):** → [`docs/business/03-quan-ly-kho-chinh.md`](./docs/business/03-quan-ly-kho-chinh.md) (kèm spec `DM_VatTu` ở [`.scratch/main-warehouse-category/spec.md`](./.scratch/main-warehouse-category/spec.md))
- **Mục 5.1 (Dashboard Tổng Quan):** → [`docs/business/01-dashboard-tong-quan.md`](./docs/business/01-dashboard-tong-quan.md) (chi tiết kỹ thuật tại [`.scratch/dashboard-overview/spec.md`](./.scratch/dashboard-overview/spec.md))
