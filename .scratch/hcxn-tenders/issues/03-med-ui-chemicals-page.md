# Ticket 03: `med-ui` — Màn hình `/tenders/chemicals` & Xuất Excel có `Tên thương mại` + `Lot / Date`

## Phạm vi
- Tạo hook `useChemicalTenders()` và service `tendersService.getChemicalTenders()`.
- Tạo trang `med-ui/app/(protected)/tenders/chemicals/page.tsx` + config cột riêng (thêm cột **`Tên thương mại`**, bấm card Hợp đồng lọc theo **`Đơn vị cung cấp`**, checklist đề xuất gọi hàng + clamp `remainingQty`).
- Cập nhật cột Excel xuất `Xuất Đề xuất gọi hàng` và `Xuất Excel (đầy đủ)` của HCXN có thêm cột **`Tên thương mại`** và cột trống **`Lot / Date`**.

## Kiểm thử (TDD seams)
- `med-ui/app/(protected)/tenders/chemicals/page.spec.tsx`: render KPI, click contract card lọc theo supplier, hiển thị cột `Tên thương mại`, checklist đề xuất + clamp, xuất Excel đầy đủ & đề xuất có cột `Tên thương mại` + `Lot / Date`.
