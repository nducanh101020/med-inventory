'use client';

import { DownloadIcon, RefreshCwIcon } from 'lucide-react';
import { Activity, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { NotConfiguredCard } from '@/components/shared/not-configured-card';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
  EXPIRY_ALERT_META,
  formatExpiryBadgeText,
  INBOUND_EXCEL_COLUMNS,
  OUTBOUND_EXCEL_COLUMNS,
} from './main-history-config';

export interface MainHistoryDrawerProps {
  selectedItem: MainWarehouseItem | null;
  onClose: () => void;
}

interface HistorySummaryToolbarProps {
  countLabel: string;
  qtyLabel: string;
  valueLabel: string;
  count: number;
  totalQty: number;
  totalValueVnd: number;
  exportLabel: string;
  disabled: boolean;
  onExport: () => void;
}

function HistorySummaryToolbar({
  countLabel,
  qtyLabel,
  valueLabel,
  count,
  totalQty,
  totalValueVnd,
  exportLabel,
  disabled,
  onExport,
}: HistorySummaryToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
      <div className="flex flex-wrap gap-4 text-muted-foreground">
        <span>
          {countLabel}:{' '}
          <strong className="text-foreground">{formatVnNumber(count)}</strong>
        </span>
        <span>
          {qtyLabel}:{' '}
          <strong className="text-foreground">
            {formatVnNumber(totalQty)}
          </strong>
        </span>
        <span>
          {valueLabel}:{' '}
          <strong className="text-foreground">
            {formatVnCurrency(totalValueVnd)}
          </strong>
        </span>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={onExport}
      >
        <DownloadIcon data-icon="inline-start" />
        {exportLabel}
      </Button>
    </div>
  );
}

function useDebouncedString(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function MainHistoryDrawerBody({
  selectedItem,
}: {
  selectedItem: MainWarehouseItem;
}) {
  const [activeTab, setActiveTab] = useState<'inbound' | 'outbound'>('inbound');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentInput, setDepartmentInput] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const debouncedDepartment = useDebouncedString(departmentInput, 250);

  const { data, error, isLoading, isValidating, refreshHistory } =
    useMainHistory(selectedItem.maVt, {
      from: fromDate,
      to: toDate,
      department: debouncedDepartment,
    });

  const displayItem =
    data?.status === 'OK' && data.item ? data.item : selectedItem;

  const handleExportTab = async (tab: 'inbound' | 'outbound') => {
    if (!data || data.status !== 'OK') {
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
    <>
      <DialogHeader className="border-b px-6 py-4">
        <div className="flex flex-wrap items-center gap-2 pr-8">
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            Mã VT: {displayItem.maVt || '-'}
          </span>
          <Badge
            variant={EXPIRY_ALERT_META[displayItem.expiryAlertStatus].badgeVariant}
          >
            {formatExpiryBadgeText(displayItem)}
          </Badge>
        </div>
        <DialogTitle className="text-lg">{displayItem.tenDungChung}</DialogTitle>
        <DialogDescription className="max-w-[65ch]">
          {displayItem.tenThuongMai
            ? `Tên thương mại: ${displayItem.tenThuongMai} · ĐVT: ${displayItem.unit || '-'}`
            : `ĐVT: ${displayItem.unit || '-'}`}
        </DialogDescription>
      </DialogHeader>

      <div
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-4"
        data-lenis-prevent
      >
        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-secondary/40 p-3 text-xs tabular-nums sm:grid-cols-4">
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
              value={departmentInput}
              onChange={(event) => setDepartmentInput(event.target.value)}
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
              data-icon="inline-start"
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
        ) : data?.status === 'NOT_CONFIGURED' ? (
          <NotConfiguredCard
            screenTitle="Lịch sử Kho Chính"
            message={data.message}
            isRetrying={isValidating}
            onRetry={() => void refreshHistory()}
          />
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
              <div className="mt-3 flex flex-col gap-3" role="tabpanel">
                <HistorySummaryToolbar
                  countLabel="Số lần nhập"
                  qtyLabel="Tổng SL nhập"
                  valueLabel="Tổng giá trị"
                  count={data.totals.inboundCount}
                  totalQty={data.totals.totalInboundQty}
                  totalValueVnd={data.totals.totalInboundValueVnd}
                  exportLabel="Xuất Excel Nhập kho"
                  disabled={isExporting || data.inboundReceipts.length === 0}
                  onExport={() => void handleExportTab('inbound')}
                />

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
                        <TableHead>ĐVT</TableHead>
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
                            <TableCell>{row.unit || '-'}</TableCell>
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
                            colSpan={9}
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
              <div className="mt-3 flex flex-col gap-3" role="tabpanel">
                <HistorySummaryToolbar
                  countLabel="Số lần xuất"
                  qtyLabel="Tổng SL xuất"
                  valueLabel="Tổng giá trị"
                  count={data.totals.outboundCount}
                  totalQty={data.totals.totalOutboundQty}
                  totalValueVnd={data.totals.totalOutboundValueVnd}
                  exportLabel="Xuất Excel Xuất kho"
                  disabled={isExporting || data.outboundDispatches.length === 0}
                  onExport={() => void handleExportTab('outbound')}
                />

                <div className="overflow-x-auto rounded-lg border">
                  <Table>
                    <TableHeader className="bg-secondary/70">
                      <TableRow>
                        <TableHead>Ngày sử dụng</TableHead>
                        <TableHead>Số phiếu</TableHead>
                        <TableHead>Khoa phòng</TableHead>
                        <TableHead>ĐVT</TableHead>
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
                            <TableCell>{row.unit || '-'}</TableCell>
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
                            colSpan={8}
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
    </>
  );
}

export function MainHistoryDrawer({
  selectedItem,
  onClose,
}: MainHistoryDrawerProps) {
  return (
    <Dialog
      open={Boolean(selectedItem)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="flex max-h-[88vh] w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl"
        data-lenis-prevent
      >
        {selectedItem ? (
          <MainHistoryDrawerBody
            key={selectedItem.maVt}
            selectedItem={selectedItem}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
