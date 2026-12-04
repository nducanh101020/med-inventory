# Medical Inventory & Tender Tracking

Hệ thống theo dõi **Gói thầu** vật tư tiêu hao, tồn kho **Kho Chính**, và xuất–nhập–tồn **Kho Lẻ** của bệnh viện trên dữ liệu nguồn Google Spreadsheets.

## Language

### Nhóm Thầu & Tiếp Liệu (Screen 4)

**Gói thầu**:
Hồ sơ đấu thầu mua sắm vật tư tiêu hao theo năm (ví dụ `Thông tin gói thầu`), bao gồm nhiều **Phần** và hợp đồng với nhà cung cấp.
_Avoid_: Đợt nhập, Đơn hàng

**Phần**:
Phân nhóm kỹ thuật con thuộc một **Gói thầu** (như `NS26`, `BG26`, `BK26`, `OD26`, `VT26`, `KK26`, `HC26`), gắn với một hợp đồng và đơn vị cung cấp cụ thể.
_Avoid_: Kho, Khoa phòng

**Mã**:
Định danh duy nhất của một mặt hàng vật tư trong **Phần** thầu ở sheet `Ban nhap thong tin VTTH` (cột `C`, ví dụ `NS26-1`).
_Avoid_: Mã VT, ID VT, Mã DMC

**Cảnh báo hết thầu**:
Trạng thái cảnh báo mức độ sắp hết số lượng trúng thầu của một **Mã** mặt hàng, nối với nguồn cảnh báo ngoài hoặc giữ trạng thái chưa liên kết (`UNLINKED`).
_Avoid_: Cảnh báo date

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

### Nhóm Kho Chính (Screen 3)

**Kho Chính**:
Phân hệ quản lý tồn kho tổng, nhập lô hạn dùng và xuất kho toàn viện từ bộ sổ `The_kho_dien_tu_CSDL` (`TongHop`, `NhapKho`, `XuatKho`).
_Avoid_: Kho Lẻ

**Mã VT**:
Mã định danh vật tư chuẩn hóa trong **Kho Chính** (giữ nguyên dấu tiếng Việt như `BỘ 001`), dùng làm khóa bảng `TongHop` (cột `A`) và để nối lịch sử từ `NhapKho` (`ID vật tư`, cột `E`) cùng `XuatKho` (`ID VT`, cột `D`).
_Avoid_: ID VT, Mã, Mã DMC

**Tên dùng chung**:
Tên gọi chuẩn hóa dùng chung cho nhiều mặt hàng tương đương trong **Kho Chính** (`TongHop` cột `B`), đóng vai trò tiêu đề chính khi mở chi tiết nhập/xuất.
_Avoid_: Tên thương mại, Tên danh mục dùng chung

**Tên thương mại**:
Tên gọi thương mại cụ thể theo hãng/nhà sản xuất của một **Mã VT** trong **Kho Chính** (`TongHop` cột `C`).
_Avoid_: Tên dùng chung

**Lô date**:
Mã số lô sản xuất của một lần nhập **Kho Chính** (`NhapKho` cột `G`), gắn liền với ngày `Hạn sử dụng` (`NhapKho` cột `H`).
_Avoid_: Số chứng từ, Số hóa đơn

**Cảnh báo date**:
Trạng thái cảnh báo hạn sử dụng của một **Mã VT** trong **Kho Chính**, suy dẫn từ `Hạn sử dụng` sớm nhất hợp lệ trong `NhapKho` (cột `H`, bỏ qua ô trống và mốc dài hạn `>= 2050` như `31/12/2050`).
_Avoid_: Cảnh báo hết thầu
