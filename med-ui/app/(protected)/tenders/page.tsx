'use client';

import { DownloadIcon, RefreshCwIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  InventoryDataTable,
  type InventoryColumnDef,
} from '@/components/shared/inventory-data-table';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useTenders } from '@/hooks/use-tenders';
import { exportRowsToXlsx, type ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
  formatVnPercent,
  percentToExcelRatio,
} from '@/lib/formatters/vn-format';
import type { TenderItem } from '@/services/types';

type PercentOperator = '>=' | '<=' | '>' | '<';

const TENDER_COLUMNS: InventoryColumnDef<TenderItem>[] = [
  {
    accessorKey: 'code',
    header: 'Mã',
    cell: ({ row }) => (
      <span className="font-mono font-medium tabular-nums">
        {row.original.code}
      </span>
    ),
  },
  {
    accessorKey: 'partCode',
    header: 'Phần',
    cell: ({ row }) => <Badge variant="outline">{row.original.partCode}</Badge>,
  },
  {
    accessorKey: 'unit',
    header: 'Đơn vị tính',
    cell: ({ row }) => row.original.unit || '-',
  },
  {
    accessorKey: 'description',
    header: 'Danh mục & Đơn vị cung cấp',
    cell: ({ row }) => (
      <div className="max-w-md space-y-0.5">
        <p className="font-medium text-foreground">{row.original.description}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.supplier}
          {row.original.contractNumber
            ? ` · HĐ ${row.original.contractNumber}`
            : ''}
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'unitPriceVnd',
    header: 'Đơn giá',
    cell: ({ row }) => (
      <span className="block text-right font-mono tabular-nums">
        {formatVnCurrency(row.original.unitPriceVnd)}
      </span>
    ),
  },
  {
    accessorKey: 'awardedQty',
    header: 'SL trúng thầu',
    cell: ({ row }) => (
      <span className="block text-right font-mono tabular-nums">
        {formatVnNumber(row.original.awardedQty)}
      </span>
    ),
  },
  {
    accessorKey: 'calledQty',
    header: 'Gọi hàng',
    cell: ({ row }) => (
      <span className="block text-right font-mono tabular-nums">
        {formatVnNumber(row.original.calledQty)}
      </span>
    ),
  },
  {
    accessorKey: 'executedQty',
    header: 'Đã thực hiện',
    cell: ({ row }) => (
      <span className="block text-right font-mono tabular-nums">
        {formatVnNumber(row.original.executedQty)}
      </span>
    ),
  },
  {
    accessorKey: 'executedPercent',
    header: '% đã thực hiện',
    cell: ({ row }) => {
      const pct = row.original.executedPercent;
      const barWidth =
        pct !== null ? Math.min(100, Math.max(0, Math.round(pct))) : 0;
      return (
        <div className="flex min-w-24 flex-col gap-1">
          <span className="text-right font-mono text-xs tabular-nums">
            {formatVnPercent(pct)}
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: 'remainingQty',
    header: 'Còn lại thầu',
    cell: ({ row }) => (
      <span className="block text-right font-mono tabular-nums">
        {formatVnNumber(row.original.remainingQty)}
      </span>
    ),
  },
  {
    accessorKey: 'exhaustionAlertStatus',
    header: 'Cảnh báo hết thầu',
    cell: () => (
      <Badge variant="secondary" className="text-muted-foreground">
        Chưa liên kết (UNLINKED)
      </Badge>
    ),
  },
];

const SLIM_CATALOG_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] = [
  { header: 'STT', kind: 'integer', getValue: (_row, idx) => idx + 1, minWidth: 6 },
  { header: 'Mã', kind: 'text', getValue: (row) => row.code, minWidth: 12 },
  { header: 'Đơn vị tính', kind: 'text', getValue: (row) => row.unit, minWidth: 14 },
  {
    header: 'Danh mục và đơn vị cung cấp',
    kind: 'text',
    getValue: (row) =>
      row.supplier ? `${row.description} - ${row.supplier}` : row.description,
    minWidth: 32,
  },
];

const FULL_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] = [
  ...SLIM_CATALOG_EXCEL_COLUMNS,
  {
    header: 'Số lượng trúng thầu',
    kind: 'integer',
    getValue: (row) => row.awardedQty,
  },
  {
    header: '% đã thực hiện',
    kind: 'percent',
    getValue: (row) => percentToExcelRatio(row.executedPercent),
  },
  {
    header: 'Còn lại thầu',
    kind: 'integer',
    getValue: (row) => row.remainingQty,
  },
  {
    header: 'Cảnh báo hết thầu',
    kind: 'text',
    getValue: () => 'Chưa liên kết (UNLINKED)',
  },
];

function buildExportDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function matchesPercentFilter(
  percent: number | null,
  operator: PercentOperator,
  thresholdRaw: string,
): boolean {
  const trimmed = thresholdRaw.trim();
  if (!trimmed) {
    return true;
  }
  const threshold = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(threshold)) {
    return true;
  }
  if (percent === null) {
    return false;
  }
  if (operator === '>=') return percent >= threshold;
  if (operator === '<=') return percent <= threshold;
  if (operator === '>') return percent > threshold;
  return percent < threshold;
}

export default function TendersPage() {
  const { data, error, isLoading, isValidating, refreshTenders } = useTenders();

  const [searchValue, setSearchValue] = useState('');
  const [selectedPart, setSelectedPart] = useState('ALL');
  const [selectedSupplier, setSelectedSupplier] = useState('ALL');
  const [selectedAlert, setSelectedAlert] = useState('ALL');
  const [percentOperator, setPercentOperator] = useState<PercentOperator>('>=');
  const [percentThreshold, setPercentThreshold] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const filteredItems = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    return data.items.filter((item) => {
      if (selectedPart !== 'ALL' && item.partCode !== selectedPart) {
        return false;
      }
      if (selectedSupplier !== 'ALL' && item.supplier !== selectedSupplier) {
        return false;
      }
      if (
        selectedAlert !== 'ALL' &&
        item.exhaustionAlertStatus !== selectedAlert
      ) {
        return false;
      }
      return matchesPercentFilter(
        item.executedPercent,
        percentOperator,
        percentThreshold,
      );
    });
  }, [
    data,
    selectedPart,
    selectedSupplier,
    selectedAlert,
    percentOperator,
    percentThreshold,
  ]);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Không thể tải dữ liệu Gói thầu</CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'Lỗi kết nối med-api.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void refreshTenders()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  if (data.status === 'PERMISSION_DENIED') {
    return (
      <PermissionDeniedCard
        screenTitle="Quản Lý Thầu & Tiếp Liệu"
        spreadsheetId={data.spreadsheetId}
        message={data.message}
        isRetrying={isValidating}
        onRetry={() => void refreshTenders()}
      />
    );
  }

  const hasExtraFilters =
    selectedPart !== 'ALL' ||
    selectedSupplier !== 'ALL' ||
    selectedAlert !== 'ALL' ||
    percentThreshold.trim() !== '';

  const resetFilters = () => {
    setSelectedPart('ALL');
    setSelectedSupplier('ALL');
    setSelectedAlert('ALL');
    setPercentThreshold('');
    setSearchValue('');
  };

  const handleExport = async (mode: 'full' | 'slim') => {
    setIsExporting(true);
    try {
      const dateStamp = buildExportDateStamp();
      if (mode === 'slim') {
        await exportRowsToXlsx({
          fileName: `Danh_muc_rut_gon_VTTH_${dateStamp}.xlsx`,
          sheetName: 'DanhMucRutGon',
          columns: SLIM_CATALOG_EXCEL_COLUMNS,
          rows: filteredItems,
        });
      } else {
        await exportRowsToXlsx({
          fileName: `Danh_muc_theo_doi_thau_VTTH_${dateStamp}.xlsx`,
          sheetName: 'TheoDoiThau',
          columns: FULL_TENDERS_EXCEL_COLUMNS,
          rows: filteredItems,
        });
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất file Excel thất bại.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Theo dõi Gói thầu & VTTH 2026
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Tổng hợp theo Phần, đơn vị cung cấp và tiến độ thực hiện từng Mã vật tư.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isValidating}
            onClick={() => void refreshTenders()}
          >
            <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
            Làm mới dữ liệu
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isExporting || filteredItems.length === 0}
            onClick={() => void handleExport('slim')}
          >
            <DownloadIcon />
            Xuất rút gọn danh mục
          </Button>
          <Button
            type="button"
            disabled={isExporting || filteredItems.length === 0}
            onClick={() => void handleExport('full')}
          >
            <DownloadIcon />
            Xuất Excel (Đầy đủ)
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng số Phần gói thầu</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnNumber(data.kpis.totalPackages)} phần
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng giá trị hợp đồng</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnCurrency(data.kpis.totalContractValueVnd)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng danh mục VTTH theo dõi</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnNumber(data.kpis.totalItems)} mã
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {data.contracts.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {data.contracts.map((contract) => {
            const isSelected = selectedPart === contract.partCode;
            return (
              <Card
                key={`${contract.stt}-${contract.partCode}`}
                className={
                  isSelected
                    ? 'border-primary ring-1 ring-primary/30'
                    : undefined
                }
              >
                <CardHeader className="space-y-1 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPart((prev) =>
                          prev === contract.partCode ? 'ALL' : contract.partCode,
                        )
                      }
                      className="text-left"
                    >
                      <Badge variant={isSelected ? 'default' : 'outline'}>
                        {contract.partCode}
                      </Badge>
                    </button>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      MST: {contract.taxId || '-'}
                    </span>
                  </div>
                  <CardTitle className="line-clamp-2 text-sm">
                    {contract.partTitle || contract.tenderName}
                  </CardTitle>
                  <CardDescription className="line-clamp-1 text-xs">
                    {contract.supplier}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Giá trị phần:</span>
                    <span className="font-mono font-medium">
                      {formatVnCurrency(contract.contractValueVnd)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Còn lại:</span>
                    <span className="font-mono">
                      {formatVnCurrency(contract.remainingValueVnd)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>HĐ {contract.contractNumber || '-'}</span>
                    <span>{formatVnDate(contract.signedDate)}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      <InventoryDataTable
        data={filteredItems}
        columns={TENDER_COLUMNS}
        getRowId={(row, index) => `${row.partCode}-${row.code}-${index}`}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Tìm theo Mã, danh mục, nhà cung cấp..."
        getSearchableText={(row) =>
          `${row.code} ${row.partCode} ${row.description} ${row.supplier} ${row.contractNumber}`
        }
        toolbarSlot={
          <>
            <select
              aria-label="Lọc theo Phần"
              value={selectedPart}
              onChange={(event) => setSelectedPart(event.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
            >
              <option value="ALL">Tất cả Phần</option>
              {data.kpis.parts.map((part) => (
                <option key={part} value={part}>
                  {part}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo Đơn vị cung cấp"
              value={selectedSupplier}
              onChange={(event) => setSelectedSupplier(event.target.value)}
              className="h-8 max-w-52 rounded-md border border-input bg-background px-2 text-xs text-foreground"
            >
              <option value="ALL">Tất cả nhà cung cấp</option>
              {data.kpis.suppliers.map((supplier) => (
                <option key={supplier} value={supplier}>
                  {supplier}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo Cảnh báo hết thầu"
              value={selectedAlert}
              onChange={(event) => setSelectedAlert(event.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
            >
              <option value="ALL">Cảnh báo: Tất cả</option>
              <option value="UNLINKED">Chưa liên kết (UNLINKED)</option>
            </select>

            <div className="flex items-center gap-1">
              <select
                aria-label="Toán tử phần trăm"
                value={percentOperator}
                onChange={(event) =>
                  setPercentOperator(event.target.value as PercentOperator)
                }
                className="h-8 rounded-md border border-input bg-background px-1.5 text-xs text-foreground"
              >
                <option value=">=">&ge;</option>
                <option value="<=">&le;</option>
                <option value=">">&gt;</option>
                <option value="<">&lt;</option>
              </select>
              <Input
                type="number"
                inputMode="decimal"
                aria-label="Giá trị phần trăm"
                placeholder="% TH"
                value={percentThreshold}
                onChange={(event) => setPercentThreshold(event.target.value)}
                className="h-8 w-20 text-xs tabular-nums"
              />
            </div>

            {hasExtraFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                Đặt lại
              </Button>
            ) : null}
          </>
        }
      />
    </div>
  );
}
