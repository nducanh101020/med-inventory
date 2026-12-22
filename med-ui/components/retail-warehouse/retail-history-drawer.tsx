'use client';

import { DownloadIcon, RefreshCwIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { NotConfiguredCard } from '@/components/shared/not-configured-card';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { SELECT_CONTROL_CLASS } from '@/components/shared/inventory-data-table';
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
import { useRetailHistory } from '@/hooks/use-retail-warehouse';
import {
  buildExportDateStamp,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
  formatVnPercent,
} from '@/lib/formatters/vn-format';
import type { RetailNoteBadge, RetailStockItem } from '@/services/types';
import {
  RETAIL_BADGE_META,
  RETAIL_HISTORY_EXCEL_COLUMNS,
  RETAIL_NOTE_BADGES,
} from './retail-history-config';

export interface RetailHistoryDrawerProps {
  selectedItem: RetailStockItem | null;
  departments: readonly string[];
  onClose: () => void;
}

function RetailHistoryDrawerBody({
  selectedItem,
  departments,
}: {
  selectedItem: RetailStockItem;
  departments: readonly string[];
}) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedBadge, setSelectedBadge] = useState<'ALL' | RetailNoteBadge>(
    'ALL',
  );
  const [onlyNonZeroDepartments, setOnlyNonZeroDepartments] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const { data, error, isInvalidRange, isLoading, isValidating, refreshHistory } =
    useRetailHistory(selectedItem.idVt, {
      from: fromDate,
      to: toDate,
      department: selectedDepartment || undefined,
    });

  const displayItem =
    data?.status === 'OK' && data.item ? data.item : selectedItem;

  const visibleTransactions = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    if (selectedBadge === 'ALL') {
      return data.transactions;
    }
    return data.transactions.filter((tx) =>
      tx.noteBadges.includes(selectedBadge),
    );
  }, [data, selectedBadge]);

  const displayedTotals = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return {
        transactionCount: 0,
        totalIssuedQty: 0,
        totalUnreturnedQty: 0,
        totalUsageValueVnd: 0,
      };
    }
    if (selectedBadge === 'ALL') {
      return data.totals;
    }
    return visibleTransactions.reduce(
      (acc, tx) => ({
        transactionCount: acc.transactionCount + 1,
        totalIssuedQty: acc.totalIssuedQty + (tx.issuedQty ?? 0),
        totalUnreturnedQty: acc.totalUnreturnedQty + (tx.unreturnedQty ?? 0),
        totalUsageValueVnd: acc.totalUsageValueVnd + (tx.usageValueVnd ?? 0),
      }),
      {
        transactionCount: 0,
        totalIssuedQty: 0,
        totalUnreturnedQty: 0,
        totalUsageValueVnd: 0,
      },
    );
  }, [data, selectedBadge, visibleTransactions]);

  const visibleDepartments = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    if (!onlyNonZeroDepartments) {
      return data.departmentBreakdown;
    }
    return data.departmentBreakdown.filter((dept) => dept.quantity > 0);
  }, [data, onlyNonZeroDepartments]);

  const handleExportHistory = async () => {
    if (visibleTransactions.length === 0) {
      return;
    }
    setIsExporting(true);
    try {
      const safeCode = displayItem.idVt.replace(/[^\p{L}\p{N}_-]+/gu, '_');
      await exportRowsToXlsx({
        fileName: `KhoLe_LichSu_${safeCode}_${buildExportDateStamp()}.xlsx`,
        sheetName: 'LichSuKhoLe',
        columns: RETAIL_HISTORY_EXCEL_COLUMNS,
        rows: visibleTransactions,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất Excel lịch sử Kho Lẻ thất bại.',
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
            ID VT: {displayItem.idVt}
          </span>
          <Badge variant="outline">{displayItem.category}</Badge>
        </div>
        <DialogTitle className="text-lg">{displayItem.name}</DialogTitle>
        <DialogDescription className="max-w-[65ch] tabular-nums">
          ĐVT: {displayItem.unit || '-'} · Đơn giá:{' '}
          {formatVnCurrency(displayItem.unitPriceVnd)}
        </DialogDescription>
      </DialogHeader>

      <div
        className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-4"
        data-lenis-prevent
      >
        <div className="grid grid-cols-2 gap-2 rounded-lg border bg-secondary/40 p-3 text-xs tabular-nums sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Tồn đầu kỳ</p>
            <p className="font-mono font-semibold">
              {formatVnNumber(displayItem.openingQty)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">SL sử dụng</p>
            <p className="font-mono font-semibold">
              {formatVnNumber(displayItem.retailUsedQty)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Tổng tiền (K)</p>
            <p className="font-mono font-semibold text-primary">
              {formatVnCurrency(displayItem.totalAmountVnd)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Tồn cuối kỳ</p>
            <p className="font-mono font-semibold">
              {formatVnNumber(displayItem.closingQty)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-muted-foreground">Từ ngày</span>
            <Input
              type="date"
              aria-label="Từ ngày lịch sử"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-8 w-36 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-muted-foreground">Đến ngày</span>
            <Input
              type="date"
              aria-label="Đến ngày lịch sử"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-8 w-36 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-muted-foreground">Khoa / Phòng</span>
            <select
              aria-label="Lọc Khoa Phòng lịch sử"
              value={selectedDepartment}
              onChange={(event) => setSelectedDepartment(event.target.value)}
              className={SELECT_CONTROL_CLASS}
            >
              <option value="">Tất cả Khoa / Phòng</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-muted-foreground">Nhãn ghi chú</span>
            <select
              aria-label="Lọc nhãn ghi chú"
              value={selectedBadge}
              onChange={(event) =>
                setSelectedBadge(event.target.value as 'ALL' | RetailNoteBadge)
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả nhãn</option>
              {RETAIL_NOTE_BADGES.map((badge) => (
                <option key={badge} value={badge}>
                  {badge}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isValidating || isInvalidRange}
            onClick={() => void refreshHistory()}
          >
            <RefreshCwIcon
              data-icon="inline-start"
              className={isValidating ? 'animate-spin' : undefined}
            />
            Làm mới
          </Button>
        </div>

        {isInvalidRange ? (
          <p role="alert" className="text-xs text-destructive">
            Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.
          </p>
        ) : null}

        {isLoading && !data ? (
          <Skeleton className="h-64 w-full" />
        ) : error && !data ? (
          <p className="text-sm text-destructive">
            {error instanceof Error
              ? error.message
              : 'Không thể tải lịch sử Kho Lẻ.'}
          </p>
        ) : data?.status === 'NOT_CONFIGURED' ? (
          <NotConfiguredCard
            screenTitle="Lịch sử Kho Lẻ"
            message={data.message}
            isRetrying={isValidating}
            onRetry={() => void refreshHistory()}
          />
        ) : data?.status === 'PERMISSION_DENIED' ? (
          <PermissionDeniedCard
            screenTitle="Lịch sử Kho Lẻ"
            spreadsheetId={data.spreadsheetId}
            message={data.message}
            isRetrying={isValidating}
            onRetry={() => void refreshHistory()}
          />
        ) : data?.status === 'OK' ? (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">
                    Lịch sử Xuất &amp; Hoàn chi tiết (nhap_su_dung kho le)
                  </h3>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatVnNumber(displayedTotals.transactionCount)} lượt · SL
                    xuất: {formatVnNumber(displayedTotals.totalIssuedQty)} · Chưa
                    hoàn: {formatVnNumber(displayedTotals.totalUnreturnedQty)} · Tổng
                    tiền: {formatVnCurrency(displayedTotals.totalUsageValueVnd)}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isExporting || visibleTransactions.length === 0}
                  onClick={() => void handleExportHistory()}
                >
                  <DownloadIcon data-icon="inline-start" />
                  Xuất lịch sử chi tiết
                </Button>
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader className="bg-secondary/70">
                    <TableRow>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Số phiếu</TableHead>
                      <TableHead>Khoa / Phòng</TableHead>
                      <TableHead className="text-right">SL Xuất (H)</TableHead>
                      <TableHead className="text-right">
                        Chưa hoàn (I)
                      </TableHead>
                      <TableHead className="text-right">
                        Giá trị (K)
                      </TableHead>
                      <TableHead>Ghi chú &amp; Nhãn</TableHead>
                      <TableHead>Mã DMC</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleTransactions.length > 0 ? (
                      visibleTransactions.map((tx, idx) => (
                        <TableRow
                          key={`${tx.voucherNo}-${tx.rawDate}-${idx}`}
                        >
                          <TableCell className="tabular-nums">
                            {tx.date ? formatVnDate(tx.date) : tx.rawDate}
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">
                            {tx.voucherNo || '-'}
                          </TableCell>
                          <TableCell>{tx.department || '-'}</TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {formatVnNumber(tx.issuedQty)}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {(tx.unreturnedQty ?? 0) > 0 ? (
                              <Badge variant="destructive">
                                {formatVnNumber(tx.unreturnedQty)}
                              </Badge>
                            ) : (
                              formatVnNumber(tx.unreturnedQty)
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {formatVnCurrency(tx.usageValueVnd)}
                          </TableCell>
                          <TableCell className="max-w-xs whitespace-normal wrap-break-word">
                            <div className="space-y-1">
                              <p className="text-xs">{tx.note || '-'}</p>
                              {tx.noteBadges.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {tx.noteBadges.map((badge) => (
                                    <Badge
                                      key={badge}
                                      variant={
                                        RETAIL_BADGE_META[badge].badgeVariant
                                      }
                                    >
                                      {badge}
                                    </Badge>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">
                            {tx.maDmc || '-'}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="h-16 text-center text-xs text-muted-foreground"
                        >
                          Không có giao dịch phù hợp.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  Phân bổ theo Khoa / Phòng (XNT_KHOLE)
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={onlyNonZeroDepartments}
                    onChange={(event) =>
                      setOnlyNonZeroDepartments(event.target.checked)
                    }
                  />
                  <span>Chỉ hiện khoa có phát sinh (&gt; 0)</span>
                </label>
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader className="bg-secondary/70">
                    <TableRow>
                      <TableHead className="w-12">STT</TableHead>
                      <TableHead>Tên Khoa / Phòng</TableHead>
                      <TableHead className="text-right">SL sử dụng</TableHead>
                      <TableHead className="text-right">Tỷ trọng</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleDepartments.length > 0 ? (
                      visibleDepartments.map((dept, index) => (
                        <TableRow key={dept.department}>
                          <TableCell className="font-mono text-xs tabular-nums">
                            {index + 1}
                          </TableCell>
                          <TableCell>{dept.department}</TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {formatVnNumber(dept.quantity)}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {formatVnPercent(dept.sharePercent)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-14 text-center text-xs text-muted-foreground"
                        >
                          Không có khoa phát sinh.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </>
  );
}

export function RetailHistoryDrawer({
  selectedItem,
  departments,
  onClose,
}: RetailHistoryDrawerProps) {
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
          <RetailHistoryDrawerBody
            key={selectedItem.rowKey}
            selectedItem={selectedItem}
            departments={departments}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
