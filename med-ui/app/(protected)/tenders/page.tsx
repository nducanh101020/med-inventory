'use client';

import {
  BriefcaseIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  RefreshCwIcon,
  WalletIcon,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  InventoryDataTable,
  SELECT_CONTROL_CLASS,
} from '@/components/shared/inventory-data-table';
import { KpiStatCard } from '@/components/shared/kpi-stat-card';
import { TendersCharts } from '@/components/tenders/tenders-charts';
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
import {
  buildExportDateStamp,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
} from '@/lib/formatters/vn-format';
import type { TenderItem } from '@/services/types';
import {
  clampProposedQty,
  FULL_TENDERS_EXCEL_COLUMNS,
  getTenderSearchableText,
  matchesPercentFilter,
  type PercentOperator,
  PROPOSED_TENDERS_EXCEL_COLUMNS,
  type ProposedTenderExportRow,
  SLIM_CATALOG_EXCEL_COLUMNS,
  TENDER_CHECKLIST_COLUMNS,
  type TenderSelectableItem,
  TenderSelectionContext,
} from './tenders-config';

export default function TendersPage() {
  const { data, error, isLoading, isValidating, refreshTenders } = useTenders();

  const [searchValue, setSearchValue] = useState('');
  const [selectedPart, setSelectedPart] = useState('ALL');
  const [selectedSupplier, setSelectedSupplier] = useState('ALL');
  const [selectedAlert, setSelectedAlert] = useState<'ALL' | 'UNLINKED'>(
    'UNLINKED',
  );
  const [percentOperator, setPercentOperator] = useState<PercentOperator>('>=');
  const [percentThreshold, setPercentThreshold] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const [proposedQtyByKey, setProposedQtyByKey] = useState<
    Record<string, number | ''>
  >({});
  const [clampedWarningByKey, setClampedWarningByKey] = useState<
    Record<string, boolean>
  >({});
  const [isExporting, setIsExporting] = useState(false);

  const selectableItems = useMemo<TenderSelectableItem[]>(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    return data.items.map((item, index) => ({
      ...item,
      rowKey: `${item.partCode}::${item.code}::${index}`,
    }));
  }, [data]);

  const filteredItems = useMemo(() => {
    return selectableItems.filter((item) => {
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
    selectableItems,
    selectedPart,
    selectedSupplier,
    selectedAlert,
    percentOperator,
    percentThreshold,
  ]);

  const allVisibleSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedKeys.has(item.rowKey));

  const handleToggleAllVisible = useCallback(
    (checked: boolean) => {
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        for (const item of filteredItems) {
          if (checked) {
            next.add(item.rowKey);
          } else {
            next.delete(item.rowKey);
          }
        }
        return next;
      });
    },
    [filteredItems],
  );

  const handleToggleRow = useCallback((rowKey: string, checked: boolean) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(rowKey);
      } else {
        next.delete(rowKey);
      }
      return next;
    });
  }, []);

  const handleProposedQtyChange = useCallback(
    (row: TenderSelectableItem, rawValue: string) => {
      const result = clampProposedQty(rawValue, row.remainingQty);
      setProposedQtyByKey((prev) => ({
        ...prev,
        [row.rowKey]: result.value,
      }));
      setClampedWarningByKey((prev) => ({
        ...prev,
        [row.rowKey]: result.clamped,
      }));
      if (typeof result.value === 'number' && result.value > 0) {
        setSelectedKeys((prev) => {
          if (prev.has(row.rowKey)) {
            return prev;
          }
          const next = new Set(prev);
          next.add(row.rowKey);
          return next;
        });
      }
    },
    [],
  );

  const selectionContextValue = useMemo(
    () => ({
      selectedKeys,
      proposedQtyByKey,
      clampedWarningByKey,
      allVisibleSelected,
      onToggleAllVisible: handleToggleAllVisible,
      onToggleRow: handleToggleRow,
      onProposedQtyChange: handleProposedQtyChange,
    }),
    [
      selectedKeys,
      proposedQtyByKey,
      clampedWarningByKey,
      allVisibleSelected,
      handleToggleAllVisible,
      handleToggleRow,
      handleProposedQtyChange,
    ],
  );

  const selectedExportRows = useMemo<ProposedTenderExportRow[]>(() => {
    return selectableItems
      .filter((item) => selectedKeys.has(item.rowKey))
      .map((item) => {
        const rawQty = proposedQtyByKey[item.rowKey];
        const maxRemaining =
          item.remainingQty !== null && item.remainingQty > 0
            ? item.remainingQty
            : 0;
        const proposedQty =
          typeof rawQty === 'number' ? Math.min(rawQty, maxRemaining) : 0;
        return {
          ...item,
          proposedQty,
        };
      });
  }, [selectableItems, selectedKeys, proposedQtyByKey]);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col gap-6">
        <div
        data-feedback-region="Thẻ KPI Gói thầu"
        className="grid gap-4 md:grid-cols-3"
      >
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
    selectedAlert !== 'UNLINKED' ||
    percentThreshold.trim() !== '' ||
    searchValue.trim() !== '';

  const resetFilters = () => {
    setSelectedPart('ALL');
    setSelectedSupplier('ALL');
    setSelectedAlert('UNLINKED');
    setPercentThreshold('');
    setSearchValue('');
  };

  const handleExportProposed = async () => {
    if (selectedExportRows.length === 0) {
      return;
    }
    setIsExporting(true);
    try {
      const dateStamp = buildExportDateStamp();
      await exportRowsToXlsx({
        fileName: `De_xuat_goi_thau_VTTH_${dateStamp}.xlsx`,
        sheetName: 'DeXuatThau',
        columns: PROPOSED_TENDERS_EXCEL_COLUMNS,
        rows: selectedExportRows,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất file Excel thất bại.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExport = async (
    rowsToExport: TenderItem[],
    mode: 'full' | 'slim',
  ) => {
    setIsExporting(true);
    try {
      const dateStamp = buildExportDateStamp();
      if (mode === 'slim') {
        await exportRowsToXlsx({
          fileName: `Danh_muc_rut_gon_VTTH_${dateStamp}.xlsx`,
          sheetName: 'DanhMucRutGon',
          columns: SLIM_CATALOG_EXCEL_COLUMNS,
          rows: rowsToExport,
        });
      } else {
        await exportRowsToXlsx({
          fileName: `Danh_muc_theo_doi_thau_VTTH_${dateStamp}.xlsx`,
          sheetName: 'TheoDoiThau',
          columns: FULL_TENDERS_EXCEL_COLUMNS,
          rows: rowsToExport,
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

        <Button
          type="button"
          variant="outline"
          disabled={isValidating}
          onClick={() => void refreshTenders()}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Làm mới dữ liệu
        </Button>
      </div>

      <div
        data-feedback-region="Thẻ KPI Gói thầu"
        className="grid gap-4 md:grid-cols-3"
      >
        <KpiStatCard
          title="Tổng số Phần gói thầu"
          value={`${formatVnNumber(data.kpis.totalPackages)} phần`}
          subtitle={`${formatVnNumber(data.kpis.suppliers.length)} nhà cung cấp tham gia`}
          icon={<BriefcaseIcon className="size-4" />}
          tone="primary"
        />
        <KpiStatCard
          title="Tổng giá trị hợp đồng"
          value={formatVnCurrency(data.kpis.totalContractValueVnd)}
          subtitle="Tổng giá trị các hợp đồng đã ký"
          icon={<WalletIcon className="size-4" />}
          tone="ok"
        />
        <KpiStatCard
          title="Tổng danh mục VTTH theo dõi"
          value={`${formatVnNumber(data.kpis.totalItems)} mã`}
          subtitle="Theo dõi tỷ lệ thực hiện từng mã vật tư"
          icon={<FileSpreadsheetIcon className="size-4" />}
          tone="default"
        />
      </div>

      <TendersCharts contracts={data.contracts} items={data.items} />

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

      <TenderSelectionContext.Provider value={selectionContextValue}>
        <InventoryDataTable
          data={filteredItems}
          columns={TENDER_CHECKLIST_COLUMNS}
          getRowId={(row) => row.rowKey}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Tìm theo Mã, danh mục, nhà cung cấp..."
        getSearchableText={getTenderSearchableText}
        renderExportActions={(visibleFilteredRows) => (
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isExporting || selectedExportRows.length === 0}
              onClick={() => void handleExportProposed()}
            >
              <FileSpreadsheetIcon />
              Xuất đề xuất đã chọn ({selectedExportRows.length})
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExporting || visibleFilteredRows.length === 0}
              onClick={() => void handleExport(visibleFilteredRows, 'slim')}
            >
              <DownloadIcon />
              Xuất rút gọn danh mục
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isExporting || visibleFilteredRows.length === 0}
              onClick={() => void handleExport(visibleFilteredRows, 'full')}
            >
              <DownloadIcon />
              Xuất Excel (Đầy đủ)
            </Button>
          </>
        )}
        toolbarSlot={
          <>
            <select
              aria-label="Lọc theo Phần"
              value={selectedPart}
              onChange={(event) => setSelectedPart(event.target.value)}
              className={SELECT_CONTROL_CLASS}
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
              className={`${SELECT_CONTROL_CLASS} max-w-52`}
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
              onChange={(event) =>
                setSelectedAlert(event.target.value as 'ALL' | 'UNLINKED')
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="UNLINKED">Chưa liên kết (UNLINKED)</option>
              <option value="ALL">Cảnh báo: Tất cả</option>
            </select>

            <div className="flex items-center gap-1">
              <select
                aria-label="Toán tử phần trăm"
                value={percentOperator}
                onChange={(event) =>
                  setPercentOperator(event.target.value as PercentOperator)
                }
                className={SELECT_CONTROL_CLASS}
              >
                <option value=">=">&ge;</option>
                <option value="<=">&le;</option>
                <option value=">">&gt;</option>
                <option value="<">&lt;</option>
                <option value="=">=</option>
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
      </TenderSelectionContext.Provider>
    </div>
  );
}
