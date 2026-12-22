# Medical Inventory & Tender Tracking

Hệ thống theo dõi **Gói thầu** vật tư tiêu hao, tồn kho **Kho Chính**, và xuất–nhập–tồn **Kho Lẻ** của bệnh viện trên dữ liệu nguồn Google Spreadsheets.

## Language

### Nhóm Thầu & Tiếp Liệu (Screen 4: VTTH & HCXN)

**Gói thầu**:
Hồ sơ đấu thầu mua sắm vật tư tiêu hao (**VTTH**) hoặc **Hóa chất xét nghiệm (HCXN)** theo năm (ví dụ `Thông tin gói thầu`), bao gồm nhiều **Phần** và hợp đồng với nhà cung cấp.
_Avoid_: Đợt nhập, Đơn hàng

**Phần**:
Phân nhóm kỹ thuật con thuộc một **Gói thầu** (như `NS26`, `BG26`, `BK26` bên VTTH hoặc `XN26`, `CA26`, `BA26`, `SP26`, `AS26` bên HCXN), gắn với một hợp đồng và đơn vị cung cấp cụ thể.
_Avoid_: Kho, Khoa phòng

**Mã**:
Định danh duy nhất của một mặt hàng trong **Phần** thầu ở sheet `Ban nhap thong tin VTTH` (cột `C`, ví dụ `NS26-1`) hoặc `Ban nhap thong tin HCXN` (cột `D`, ví dụ `XN26-1`).
_Avoid_: Mã VT, ID VT, Mã DMC

**Hóa chất xét nghiệm (HCXN)**:
Phân hệ con thuộc nhóm **Thầu & Tiếp Liệu** (`/tenders/chemicals`), đọc từ Spreadsheet riêng (`Quan ly xuat nhap- HC - 2026`, gồm `Thông tin gói thầu` và `Ban nhap thong tin HCXN`) để theo dõi tiến độ thực hiện hóa chất, tách riêng cột **Tên thương mại** và bổ sung cột trống `Lot / Date` khi xuất Excel.
_Avoid_: VTTH, Kho Chính

### Nhóm Kho Lẻ (Screen 2)

**Kho Lẻ**:
Phân hệ theo dõi xuất – nhập – tồn và cấp phát vật tư theo 12 khoa/phòng từ bảng tổng hợp `XNT_KHOLE` và sổ giao dịch `nhap_su_dung kho le`.
_Avoid_: Kho Chính

**ID VT**:
Mã định danh vật tư dùng làm khóa chính trong **Kho Lẻ** để nối bảng tổng hợp `XNT_KHOLE` (cột `A`) với lịch sử giao dịch `nhap_su_dung kho le` (cột `D`).
_Avoid_: Mã VT, Mã DMC, Mã

**Mã DMC**:
Mã danh mục dùng chung bệnh viện trong sheet `TONG_HOP_DMC_KHOA` (cột `A`) và cột tham chiếu `Ma_DMC` (cột `N`) của `nhap_su_dung kho le`.
_Avoid_: ID VT, Mã VT

**Khoa Ngũ Quan**:
Nhóm khoa phòng tổng hợp trong **Kho Lẻ** có các chuyên khoa con (`Da liễu`, `RHM`, `TMH`) và phân bổ tủ trực được ghi nhận tại cột `Ghi chú` (cột `M` của `nhap_su_dung kho le`).
_Avoid_: Khoa phòng khác

**Tủ trực**:
Từ khóa phân loại vật tư cấp phát cho tủ trực cấp cứu của các khoa, được trích xuất làm nhãn nổi bật từ cột `Ghi chú` (cột `M` của `nhap_su_dung kho le`).
_Avoid_: Kho Lẻ, Kho Chính

**Danh mục tiêu thụ theo Khoa/Phòng**:
Tập hợp các mặt hàng vật tư, hóa chất khác nhau có phát sinh xuất sử dụng cho một khoa/phòng (loại trừ **Luân chuyển nội bộ** sang Kho Lẻ): tại **Kho Lẻ** phân biệt theo **ID VT** trên `XNT_KHOLE` với tổng `Giá trị sử dụng`; tại **Kho Chính** phân biệt theo **Mã VT** duy nhất (sau chuẩn hóa viết hoa, trim khoảng trắng) trên `XuatKho`, đi kèm tổng `Giá trị sử dụng` theo tháng hoặc kỳ lọc.
_Avoid_: Số lượng cộng gộp khác ĐVT (`đv`), Tổng số dòng phiếu xuất

**Luân chuyển nội bộ Kho Lẻ**:
Các dòng xuất trên `XuatKho` từ **Kho Chính** cấp cho `Kho lẻ tây y` hoặc `Kho lẻ nội trú`; được loại trừ khi thống kê tiêu thụ thực tế của từng khoa/phòng trên Dashboard để tránh tính trùng với số liệu xuất của **Kho Lẻ**.
_Avoid_: Tiêu thụ Khoa/Phòng

### Nhóm Kho Chính (Screen 3)

**Kho Chính**:
Phân hệ quản lý tồn kho tổng, nhập lô hạn dùng và xuất kho toàn viện từ bộ sổ `The_kho_dien_tu_CSDL` (`TongHop`, `NhapKho`, `XuatKho`).
_Avoid_: Kho Lẻ

**Mã VT**:
Mã định danh vật tư chuẩn hóa trong **Kho Chính** (giữ nguyên dấu tiếng Việt như `BỘ 001`), dùng làm khóa bảng `TongHop` (cột `A`) và để nối lịch sử từ `NhapKho` (`ID vật tư`, cột `E`), `XuatKho` (`ID VT`, cột `D`) cùng danh mục `DM_VatTu`.
_Avoid_: ID VT, Mã, Mã DMC

**Tên dùng chung**:
Tên gọi chuẩn hóa dùng chung cho nhiều mặt hàng tương đương trong **Kho Chính** (`TongHop` cột `B`), đóng vai trò tiêu đề chính khi mở chi tiết nhập/xuất.
_Avoid_: Tên thương mại, Tên danh mục dùng chung

**Tên thương mại**:
Tên gọi thương mại cụ thể theo hãng/nhà sản xuất của một **Mã VT** trong **Kho Chính** (`TongHop` cột `C`) hoặc của một **Mã** hóa chất trong **HCXN** (`Ban nhap thong tin HCXN` cột `F`).
_Avoid_: Tên dùng chung

**Lô date**:
Mã số lô sản xuất của một lần nhập **Kho Chính** (`NhapKho` cột `G`), gắn liền với ngày `Hạn sử dụng` (`NhapKho` cột `H`).
_Avoid_: Số chứng từ, Số hóa đơn

**Cảnh báo date**:
Trạng thái cảnh báo hạn sử dụng của một **Mã VT** trong **Kho Chính**, suy dẫn từ `Hạn sử dụng` sớm nhất hợp lệ trong `NhapKho` (cột `H`, bỏ qua ô trống và mốc dài hạn `>= 2050` như `31/12/2050`).
_Avoid_: Cảnh báo hết thầu

**Loại vật tư**:
Phân loại vật tư theo nguồn gốc sử dụng (VD `Vật tư`, `Hóa chất`, `Vật tư y dụng cụ khác`), đọc từ cột `Loại vật tư` của danh mục `DM_VatTu` (cột `K`) cho **Kho Chính** và của `XNT_KHOLE` (cột `C`) cho **Kho Lẻ**; ô trống ở **Kho Lẻ** chuẩn hoá thành `Chưa phân loại`, mã không tìm thấy ở **Kho Chính** hiển thị `-`.
_Avoid_: Nhóm, Phân loại, Tủ trực
