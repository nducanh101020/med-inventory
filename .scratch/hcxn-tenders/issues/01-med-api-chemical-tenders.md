# Ticket 01: `med-api` — Chemical Tenders Config, Permissions & Parser

## Phạm vi
- Mở rộng `ScreenPermissionMatrix` & `SheetConfig` với khóa `chemicalTenders` (`spreadsheetId`, `contractsRange`, `itemsRange`).
- Cập nhật `SettingsController` / `SheetConfigService` và `/auth/me` permission check cho `chemicalTenders`.
- Tạo `chemical-tenders.parser.ts` (parse `Thông tin gói thầu` cho phép `STT` trống + pad MST + trim `\n`, và parse `Ban nhap thong tin HCXN` header dòng 2, data dòng 6, tách `tradeName`).
- Thêm endpoint `GET /api/v1/tenders/chemicals` trong `TendersController` / `TendersService`.

## Kiểm thử (TDD seams)
- Unit test parser từ fixture CSV thực tế (`Thông tin gói thầu` thiếu STT dòng 6–8, `\n` ở nhà cung cấp, `#N/A`; `Ban nhap thong tin HCXN` header dòng 2, data dòng 6, `tradeName`, `% đã sử dụng`).
- Service/controller test cho `/tenders/chemicals` & `/settings` validation.
