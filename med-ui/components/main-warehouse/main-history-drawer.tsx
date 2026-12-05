'use client';

import { DownloadIcon, RefreshCwIcon } from 'lucide-react';
import { Activity, useState } from 'react';
import { toast } from 'sonner';
import {
  EXPIRY_ALERT_META,
  formatExpiryBadgeText,
  INBOUND_EXCEL_COLUMNS,
  OUTBOUND_EXCEL_COLUMNS,
} from '@/app/(protected)/main-warehouse/main-warehouse-config';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMainHistory } from '@/hooks/use-main-warehouse';
import {
  buildExportDateStamp,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
} from '@/lib/formatters/vn-format';
import type { MainWarehouseItem } from '@/services/types';

export interface MainHistoryDrawerProps {
  selectedItem: MainWarehouseItem | null;
  onClose: () => void;
}

export function MainHistoryDrawer({
  selectedItem,
  onClose,
}: MainHistoryDrawerProps) {
  const [activeTab, setActiveTab] = useState<'inbound' | 'outbound'>('inbound');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const { data, error, isLoading, isValidating, refreshHistory } =
    useMainHistory(selectedItem?.maVt ?? null, {
      from: fromDate,
      to: toDate,
      department: departmentFilter,
    });

  const displayItem =
    data?.status === 'OK' && data.item ? data.item : selectedItem;

  const handleExportTab = async (tab: 'inbound' | 'outbound') => {
    if (!data || data.status !== 'OK' || !displayItem) {
      return;
    }
    setIsExporting(true);
    try {
      const dateStamp = buildExportDateStamp();
      const safeCode = displayItem.maVt.replace(/[^\p{L}\p{N}_-]+/gu, '_');
      if (tab === 'inbound') {
        await exportRowsToXlsx({
          fileName: `KhoChinh_NhapKho_${safeCode}_${dateStamp}.xlsx`,
          sheetName: 'NhapKho',
          columns: INBOUND_EXCEL_COLUMNS,
          rows: data.inboundReceipts,
        });
      } else {
        await exportRowsToXlsx({
          fileName: `KhoChinh_XuatKho_${safeCode}_${dateStamp}.xlsx`,
          sheetName: 'XuatKho',
          columns: OUTBOUND_EXCEL_COLUMNS,
          rows: data.outboundDispatches,
        });
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất Excel lịch sử thất bại.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Sheet
      open={Boolean(selectedItem)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-3xl"
        data-lenis-prevent
      >
        <SheetHeader className="border-b pb-4">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <span className="font-mono text-xs text-muted-foreground">
              Mã VT: {displayItem?.maVt ?? '-'}
            </span>
            {displayItem ? (
              <Badge
                variant={
                  EXPIRY_ALERT_META[displayItem.expiryAlertStatus].badgeVariant
                }
              >
                {formatExpiryBadgeText(displayItem)}
              </Badge>
            ) : null}
          </div>
          <SheetTitle className="text-lg">
            {displayItem?.tenDungChung ?? 'Chi tiết Nhập / Xuất Kho Chính'}
          </SheetTitle>
          <SheetDescription className="max-w-[65ch]">
            {displayItem?.tenThuongMai
              ? `Tên thương mại: ${displayItem.tenThuongMai} · ĐVT: ${displayItem.unit || '-'}`
              : `ĐVT: ${displayItem?.unit || '-'}`}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 p-4">
          {displayItem ? (
            <div className="grid grid-cols-2 gap-2 rounded-lg border bg-secondary/40 p-3 text-xs tabular-nums sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground">Tồn đầu</p>
                <p className="font-mono font-semibold">
                  {formatVnNumber(displayItem.openingQty)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Tổng Nhập</p>
                <p className="font-mono font-semibold">
                  {formatVnNumber(displayItem.inboundQty)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Tổng Xuất</p>
                <p className="font-mono font-semibold">
                  {formatVnNumber(displayItem.outboundQty)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Tồn cuối</p>
                <p className="font-mono font-semibold text-primary">
                  {formatVnNumber(displayItem.closingQty)}
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Từ ngày</span>
              <Input
                type="date"
                aria-label="Từ ngày"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="h-8 w-36 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Đến ngày</span>
              <Input
                type="date"
                aria-label="Đến ngày"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="h-8 w-36 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Khoa phòng (Xuất)</span>
              <Input
                aria-label="Lọc Khoa phòng"
                placeholder="VD: Khoa Cấp Cứu..."
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="h-8 w-44 text-xs"
              />
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isValidating}
              onClick={() => void refreshHistory()}
            >
              <RefreshCwIcon
                className={isValidating ? 'animate-spin' : undefined}
              />
              Làm mới
            </Button>
          </div>

          {isLoading && !data ? (
            <Skeleton className="h-64 w-full" />
          ) : error && !data ? (
            <p className="text-sm text-destructive">
              {error instanceof Error
                ? error.message
                : 'Không thể tải lịch sử Kho Chính.'}
            </p>
          ) : data?.status === 'PERMISSION_DENIED' ? (
            <PermissionDeniedCard
              screenTitle="Lịch sử Kho Chính"
              spreadsheetId={data.spreadsheetId}
              message={data.message}
              isRetrying={isValidating}
              onRetry={() => void refreshHistory()}
            />
          ) : data?.status === 'OK' ? (
            <Tabs
              value={activeTab}
              onValueChange={(value) =>
                setActiveTab(value as 'inbound' | 'outbound')
              }
            >
              <TabsList>
                <TabsTrigger value="inbound">
                  Lịch sử Nhập kho ({data.totals.inboundCount})
                </TabsTrigger>
                <TabsTrigger value="outbound">
                  Lịch sử Xuất kho ({data.totals.outboundCount})
                </TabsTrigger>
              </TabsList>

              <Activity mode={activeTab === 'inbound' ? 'visible' : 'hidden'}>
                <div className="mt-3 space-y-3" role="tabpanel">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex flex-wrap gap-4 text-muted-foreground">
                      <span>
                        Số lần nhập:{' '}
                        <strong className="text-foreground">
                          {formatVnNumber(data.totals.inboundCount)}
                        </strong>
                      </span>
                      <span>
                        Tổng SL nhập:{' '}
                        <strong className="text-foreground">
                          {formatVnNumber(data.totals.totalInboundQty)}
                        </strong>
                      </span>
                      <span>
                        Tổng giá trị:{' '}
                        <strong className="text-foreground">
                          {formatVnCurrency(data.totals.totalInboundValueVnd)}
                        </strong>
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isExporting || data.inboundReceipts.length === 0}
                      onClick={() => void handleExportTab('inbound')}
                    >
                      <DownloadIcon />
                      Xuất Excel Nhập kho
                    </Button>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader className="bg-secondary/70">
                        <TableRow>
                          <TableHead>Ngày nhập</TableHead>
                          <TableHead>Hóa đơn</TableHead>
                          <TableHead>Chứng từ</TableHead>
                          <TableHead>Lô date</TableHead>
                          <TableHead>Hạn sử dụng</TableHead>
                          <TableHead className="text-right">SL</TableHead>
                          <TableHead className="text-right">Đơn giá</TableHead>
                          <TableHead className="text-right">Thành tiền</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.inboundReceipts.length > 0 ? (
                          data.inboundReceipts.map((row, idx) => (
                            <TableRow
                              key={`${row.voucherNo}-${row.lotNumber}-${idx}`}
                            >
                              <TableCell className="tabular-nums">
                                {row.date ? formatVnDate(row.date) : row.rawDate}
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {row.invoiceNo || '-'}
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {row.voucherNo || '-'}
                              </TableCell>
                              <TableCell className="font-mono font-medium">
                                {row.lotNumber || '-'}
                              </TableCell>
                              <TableCell className="tabular-nums">
                                {row.expiryDate
                                  ? formatVnDate(row.expiryDate)
                                  : row.rawExpiryDate || '-'}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnNumber(row.quantity)}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnCurrency(row.unitPriceVnd)}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnCurrency(row.totalValueVnd)}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={8}
                              className="h-16 text-center text-xs text-muted-foreground"
                            >
                              Không có giao dịch nhập kho.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </Activity>

              <Activity mode={activeTab === 'outbound' ? 'visible' : 'hidden'}>
                <div className="mt-3 space-y-3" role="tabpanel">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex flex-wrap gap-4 text-muted-foreground">
                      <span>
                        Số lần xuất:{' '}
                        <strong className="text-foreground">
                          {formatVnNumber(data.totals.outboundCount)}
                        </strong>
                      </span>
                      <span>
                        Tổng SL xuất:{' '}
                        <strong className="text-foreground">
                          {formatVnNumber(data.totals.totalOutboundQty)}
                        </strong>
                      </span>
                      <span>
                        Tổng giá trị:{' '}
                        <strong className="text-foreground">
                          {formatVnCurrency(data.totals.totalOutboundValueVnd)}
                        </strong>
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        isExporting || data.outboundDispatches.length === 0
                      }
                      onClick={() => void handleExportTab('outbound')}
                    >
                      <DownloadIcon />
                      Xuất Excel Xuất kho
                    </Button>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader className="bg-secondary/70">
                        <TableRow>
                          <TableHead>Ngày sử dụng</TableHead>
                          <TableHead>Số phiếu</TableHead>
                          <TableHead>Khoa phòng</TableHead>
                          <TableHead className="text-right">SL</TableHead>
                          <TableHead className="text-right">Đơn giá</TableHead>
                          <TableHead className="text-right">Giá trị</TableHead>
                          <TableHead>Ghi chú</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.outboundDispatches.length > 0 ? (
                          data.outboundDispatches.map((row, idx) => (
                            <TableRow key={`${row.voucherNo}-${idx}`}>
                              <TableCell className="tabular-nums">
                                {row.date ? formatVnDate(row.date) : row.rawDate}
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {row.voucherNo || '-'}
                              </TableCell>
                              <TableCell>{row.department || '-'}</TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnNumber(row.quantity)}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnCurrency(row.unitPriceVnd)}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums">
                                {formatVnCurrency(row.totalValueVnd)}
                              </TableCell>
                              <TableCell className="whitespace-normal">
                                {row.note || '-'}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={7}
                              className="h-16 text-center text-xs text-muted-foreground"
                            >
                              Không có giao dịch xuất kho.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </Activity>
            </Tabs>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
