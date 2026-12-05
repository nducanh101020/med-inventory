---
name: Med UI
description: Cấu trúc hệ thống giao diện tối giản, chỉn chu theo Apple Design System cho Dashboard Quản Lý Kho Y Tế & Theo Dõi Thầu (`med-inventory`).
colors:
  surface-0: "#faf7f2"          # Nền sáng chính (oklch(98.5% 0.010 80))
  surface-1: "#f5f1ea"          # Nền phụ / Card / Sidebar (oklch(96% 0.012 80))
  ink-strong: "#22201e"         # Chữ tiêu đề chính (oklch(14% 0.014 80))
  ink: "#35322f"                # Chữ nội dung (oklch(22% 0.014 80))
  accent: "#2c9ea6"             # Màu nhấn chính - Teal (oklch(62% 0.130 195))
  signature: "#dfb059"          # Màu cảnh báo phụ - Saffron (oklch(78% 0.140 75))
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 2vw, 2.5rem)"
    fontWeight: 600
    lineHeight: 1.12
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "'SF Mono', ui-monospace, Menlo, Monaco, Consolas, monospace"
rounded:
  sm: "4px"
  md: "8px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  link-underline:
    textColor: "{colors.accent}"
    padding: "0"
---

# Design System: Med UI (Apple Design System cho Quản Lý Kho Y Tế)

## 1. Overview

**Creative North Star: "Quiet Precision" (Inspired by Apple macOS / Human Interface Guidelines)**

Hệ thống thiết kế cho ứng dụng web nội bộ **`med-inventory`** (4 màn hình: **Tổng Quan**, **Kho Lẻ**, **Kho Chính**, **Theo Dõi Thầu & Tiếp Liệu**). Giao diện ưu tiên độ rõ ràng của số liệu y tế, bảng tra cứu mật độ hợp lý, phân tầng thị giác sạch sẽ và thao tác nhanh trên màn hình làm việc.

### Key Characteristics:
*   **Warm Paper & Quiet Surfaces:** Nền trung tính dịu mắt cho nhân viên kho làm việc liên tục, tách vùng bằng sắc độ nền và đường kẻ mảnh (`--rule`) thay vì viền đậm.
*   **Apple System Typography:** Toàn bộ giao diện sử dụng **Sans-Serif** (`SF Pro Display` cho tiêu đề/KPI và `SF Pro Text` cho bảng/bộ lọc), kèm `SF Mono` + `tabular-nums` cho mã vật tư (`Mã`, `ID VT`, `Mã VT`), số lượng, đơn giá VNĐ (`.` ngăn cách hàng nghìn) và phần trăm.
*   **Focused Navigation & Drill-down:** Bố cục Sidebar gọn gàng chuyển đổi giữa 4 màn hình; chi tiết lịch sử Nhập/Xuất kho mở qua Drawer/Sheet trượt mượt mà, không rời khỏi ngữ cảnh bảng chính.

---

## 2. Colors

Hệ màu của dự án sử dụng không gian màu OKLCH để giữ độ sáng đồng đều giữa các trạng thái giao diện.

### Primary
*   **Teal Accent** (`oklch(62% 0.130 195)` / `#2c9ea6`): Sử dụng làm màu nhấn cho liên kết, trạng thái đang chọn trên Sidebar/Tabs và nút hành động chính (như *Đăng nhập Google*, *Xuất Excel*, *Làm mới dữ liệu*).

### Neutral
*   **Warm Paper Background** (`oklch(98.5% 0.010 80)` / `#faf7f2`): Màu nền chính dịu mắt, tránh độ chói trắng gắt.
*   **Secondary Surface** (`oklch(96% 0.012 80)` / `#f5f1ea`): Nền Card KPI, Sidebar, Header bảng dính (sticky header).
*   **Warm Ink** (`oklch(22% 0.014 80)` / `#35322f`) & **Strong Ink** (`oklch(14% 0.014 80)` / `#22201e`): Màu chữ nội dung và tiêu đề, tương phản nhẹ dịu hơn đen thuần.

### OLED Dark Mode Palette (Fumadocs / Vercel Minimalist Tokens)
Toàn bộ các biến màu giao diện trong Night Mode (`.dark`) được ánh xạ trực tiếp sang bộ màu OLED tối giản:
*   `--color-fd-background: #000;` $\to$ `--surface-0`, `--background` (Nền OLED đen thuần túy)
*   `--color-fd-card: #0a0a0a;` $\to$ `--surface-1`, `--card`, `--sidebar` (Thân card, bảng và sidebar)
*   `--color-fd-popover: #0a0a0a;` $\to$ `--surface-2`, `--popover` (Menu thả, Select và popover dropdown)
*   `--color-fd-border: #ffffff24;` $\to$ `--rule`, `--border`, `--input` (Viền kính bán trong suốt 14% alpha)
*   `--color-fd-accent: #ffffff12;` $\to$ `--accent`, `--accent-soft`, `--muted` (Hiệu ứng hover, active overlay 7% alpha)
*   `--ink-strong` / `--foreground`: `#fafafa` (Chữ trắng tương phản chuẩn WCAG AAA trên nền OLED đen)

### Named Rules
**The 10% Accent Rule.** Màu nhấn Teal chỉ được phép chiếm tối đa 10% diện tích màn hình ở bất kỳ giao diện nào. Nhờ vậy các trạng thái cảnh báo nghiệp vụ (*Hết hàng*, *Cận date <= 3 tháng*, *Sắp hết hạn 3–6 tháng*, *Tủ trực*) nổi bật tức thì khi quét mắt qua bảng.

---

## 3. Typography

### Hierarchy
*   **Display / Page Title** (`600`, `clamp(1.5rem, 1.25rem + 1vw, 2rem)`, `1.15`): Tiêu đề màn hình và giá trị KPI chính (`tabular-nums`).
*   **Section / Card Heading** (`600`, `1rem`–`1.125rem`, `1.25`): Tiêu đề khối thống kê, tiêu đề Sheet/Drawer chi tiết vật tư.
*   **Body & Table Cell** (`400`, `0.875rem`–`0.9375rem`, `1.5`): Nội dung bảng dữ liệu, thanh bộ lọc; các đoạn mô tả/cảnh báo giới hạn độ rộng `65ch`–`75ch`.
*   **Label / Mono** (`500`, `0.75rem`–`0.8125rem`, tracking `0.04em`–`0.08em`): Nhãn cột, badge trạng thái, mã định danh (`Mã`, `ID VT`, `Mã VT`, `Lô date`).

---

## 4. Elevation

Giao diện ưu tiên thiết kế phẳng (flat), phân tầng độ sâu chủ yếu bằng các sắc độ nền (`surface-0`, `surface-1`) và đường kẻ mảnh (`--rule`) thay vì đổ bóng đậm.

### Shadow Vocabulary
*   **Subtle Layer** (`0 1px 0 oklch(0% 0 0 / 0.04)`): Sử dụng cho header bảng cố định (sticky header), thanh công cụ lọc hoặc popover/sheet khi tách nhẹ khỏi nền.

---

## 5. Components

### Sidebar & Navigation Links
*   **Shape:** Không đóng khung nặng nề; mục đang chọn dùng nền `--surface-1` hoặc accent nhẹ kèm chỉ báo màu nhấn Teal.
*   **Default / Hover:** Chữ mực nhạt chuyển mượt (`180ms ease-out`) sang `--ink-strong` khi hover.

### KPI Cards & Data Tables
*   **KPI Cards:** Hiển thị 3–4 chỉ số cốt lõi phía trên bảng, dùng `tabular-nums`, khoảng thở rõ ràng giữa nhãn và giá trị.
*   **Data Table Rows:** Hàng bảng có đường kẻ mảnh `--rule`, hover highlight nhẹ toàn hàng; bấm vào tên vật tư (hoặc mã) để mở Sheet/Drawer drill-down chi tiết (`NhapKho`/`XuatKho`, `nhap_su_dung kho le`).
*   **Badges & Notes:** Cảnh báo hạn dùng, tồn kho, và nhãn cột `Ghi chú` (`Da liễu`, `RHM`, `TMH`, `Tủ trực`) dùng `Badge` semantic, **không cắt chữ** phần ghi chú quan trọng.

---

## 6. Do's and Don'ts

### Do:
*   **Do** Dùng `tabular-nums` cho toàn bộ cột số lượng, đơn giá VNĐ (`.`), phần trăm và ngày tháng (`DD/MM/YYYY`) để các cột thẳng hàng khi quét dọc.
*   **Do** Giới hạn chiều rộng các khối văn bản mô tả/hướng dẫn ở mức `65ch`–`75ch`.
*   **Do** Sử dụng biến CSS semantic (`--background`, `--card`, `--muted-foreground`, `--primary`, `--border`) thay vì hardcode màu HEX tùy hứng.

### Don't:
*   **Don't** Sử dụng màu đen tuyệt đối `#000000` hoặc màu trắng tuyệt đối `#ffffff` trong Light Mode.
*   **Don't** Sử dụng dải màu gradient trên chữ (gradient text).
*   **Don't** Sử dụng hiệu ứng chuyển động nảy hoặc đàn hồi (bounce) cho hover, table row hay drawer.
