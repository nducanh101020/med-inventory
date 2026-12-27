'use client';

import Link from 'next/link';
import {
  BriefcaseIcon,
  CheckCircle2Icon,
  DownloadIcon,
  FileSpreadsheetIcon,
  RefreshCwIcon,
  WalletIcon,
} from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  CHEMICAL_TENDER_CHECKLIST_COLUMNS,
  clampProposedQty,
  FULL_CHEMICAL_TENDERS_EXCEL_COLUMNS,
  FULL_TENDERS_EXCEL_COLUMNS,
  getTenderSearchableText,
  matchesPercentFilter,
  type PercentOperator,
  PROPOSED_CHEMICAL_TENDERS_EXCEL_COLUMNS,
  PROPOSED_TENDERS_EXCEL_COLUMNS,
  type ProposedTenderExportRow,
  SLIM_CHEMICAL_CATALOG_EXCEL_COLUMNS,
  SLIM_CATALOG_EXCEL_COLUMNS,
  TENDER_CHECKLIST_COLUMNS,
  type TenderSelectableItem,
  TenderSelectionContext,
} from '@/app/(protected)/tenders/tenders-config';
import {
  InventoryDataTable,
  SELECT_CONTROL_CLASS,
} from '@/components/shared/inventory-data-table';
import { KpiStatCard } from '@/components/shared/kpi-stat-card';
import { NotConfiguredCard } from '@/components/shared/not-configured-card';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { ConfirmOrderDialog } from '@/components/tenders/confirm-order-dialog';
import { TendersCharts } from '@/components/tenders/tenders-charts';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useChemicalTenders,
  useCustomTenderSource,
  useMonthlyTenderInvoices,
  useTenders,
} from '@/hooks/use-tenders';
import { ApiError } from '@/lib/api/api-error';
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

export type TendersVariant = 'vtth' | 'hcxn' | 'custom';

const VARIANT_META = {
  vtth: {
    pageTitle: 'Theo dõi Gói thầu & VTTH 2026',
    pageSubtitle:
      'Tổng hợp theo Phần, đơn vị cung cấp và tiến độ thực hiện từng Mã vật tư.',
    permissionScreenTitle: 'Quản Lý Thầu & Tiếp Liệu',
    errorTitle: 'Không thể tải dữ liệu Gói thầu',
    kpiRegion: 'Thẻ KPI Gói thầu',
    chartsRegion: 'Biểu đồ Gói thầu',
    kpiItemsTitle: 'Tổng danh mục VTTH theo dõi',
    kpiItemsSubtitle: 'Theo dõi tỷ lệ thực hiện từng mã vật tư',
    searchPlaceholder: 'Tìm theo Mã, danh mục, nhà cung cấp...',
    filePrefix: 'VTTH',
  },
  hcxn: {
    pageTitle: 'Theo dõi Hóa chất xét nghiệm (HCXN) 2026',
    pageSubtitle:
      'Tổng hợp theo gói máy xét nghiệm, Tên thương mại và tiến độ sử dụng từng Mã hóa chất.',
    permissionScreenTitle: 'Quản Lý Hóa Chất Xét Nghiệm',
    errorTitle: 'Không thể tải dữ liệu Hóa chất xét nghiệm',
    kpiRegion: 'Thẻ KPI Hóa chất XN',
    chartsRegion: 'Biểu đồ Hóa chất XN',
    kpiItemsTitle: 'Tổng danh mục HCXN theo dõi',
    kpiItemsSubtitle: 'Theo dõi tỷ lệ sử dụng từng mã hóa chất',
    searchPlaceholder: 'Tìm theo Mã, danh mục, tên thương mại, nhà cung cấp...',
    filePrefix: 'HCXN',
  },
} as const;

function StatusCardWithBackLink({
  isCustom,
  children,
}: {
  isCustom: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4">
      {children}
      {isCustom ? (
        <Link
          href="/tenders/list"
          className={buttonVariants({ variant: 'outline' })}
        >
          Quay về Danh sách gói thầu
        </Link>
      ) : null}
    </div>
  );
}

export function TendersWorkspace({
  variant,
  sourceId = null,
}: {
  variant: TendersVariant;
  sourceId?: string | null;
}) {
  const isCustom = variant === 'custom';
  const normalizedSourceId = isCustom ? sourceId?.trim() || null : null;
  const vtthQuery = useTenders(variant === 'vtth');
  const hcxnQuery = useChemicalTenders(variant === 'hcxn');
  const customQuery = useCustomTenderSource(normalizedSourceId, isCustom);
  const { data, error, isLoading, isValidating, refreshTenders } = isCustom
    ? customQuery
    : variant === 'hcxn'
      ? hcxnQuery
      : vtthQuery;
  const showMonthlyInvoices = variant === 'vtth';
  const {
    data: monthlyInvoices,
    isLoading: monthlyInvoicesLoading,
    refreshMonthlyInvoices,
  } = useMonthlyTenderInvoices(showMonthlyInvoices && data?.status === 'OK');

  const handleRefreshAll = () => {
    void refreshTenders();
    if (showMonthlyInvoices) {
      void refreshMonthlyInvoices();
    }
  };

  const effectivePreset: 'vtth' | 'hcxn' = isCustom
    ? (data?.source?.formatPreset ?? 'vtth')
    : variant;
  const baseMeta = VARIANT_META[effectivePreset];
  const meta = {
    ...baseMeta,
    pageTitle: isCustom
      ? (data?.source?.name ?? 'Chi tiết Gói thầu mở rộng')
      : baseMeta.pageTitle,
    permissionScreenTitle: isCustom
      ? (data?.source?.name ?? 'Gói thầu mở rộng')
      : baseMeta.permissionScreenTitle,
    filePrefix:
      isCustom && data?.source?.id
        ? data.source.id.replace(/[^a-zA-Z0-9_-]/g, '_').toUpperCase()
        : baseMeta.filePrefix,
  };

  const [searchValue, setSearchValue] = useState('');
  const [selectedPart, setSelectedPart] = useState('ALL');
  const [selectedSupplier, setSelectedSupplier] = useState('ALL');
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
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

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

  if (isCustom && !normalizedSourceId) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Chưa chọn nguồn gói thầu</CardTitle>
          <CardDescription>
            Thiếu tham số <span className="font-mono">?source=</span> trên đường
            dẫn. Vui lòng chọn một nguồn từ Danh sách gói thầu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/tenders/list" className={buttonVariants()}>
            Quay về Danh sách gói thầu
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (isLoading && !data) {
    return (
      <div className="flex flex-col gap-6">
        <div
          data-feedback-region={meta.kpiRegion}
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
    const isNotFound =
      isCustom && error instanceof ApiError && error.status === 404;
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>
            {isNotFound
              ? `Không tìm thấy nguồn gói thầu "${normalizedSourceId}"`
              : meta.errorTitle}
          </CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'Lỗi kết nối med-api.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void refreshTenders()}>
            Thử lại
          </Button>
          {isCustom ? (
            <Link
              href="/tenders/list"
              className={buttonVariants({ variant: 'outline' })}
            >
              Quay về Danh sách gói thầu
            </Link>
          ) : effectivePreset === 'hcxn' ? (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/settings" />}
            >
              Mở Cấu hình Sheet
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  if (data.status === 'NOT_CONFIGURED') {
    return (
      <StatusCardWithBackLink isCustom={isCustom}>
        <NotConfiguredCard
          screenTitle={meta.permissionScreenTitle}
          message={data.message}
          isRetrying={isValidating}
          onRetry={() => void refreshTenders()}
        />
      </StatusCardWithBackLink>
    );
  }

  if (data.status === 'PERMISSION_DENIED') {
    return (
      <StatusCardWithBackLink isCustom={isCustom}>
        <PermissionDeniedCard
          screenTitle={meta.permissionScreenTitle}
          spreadsheetId={data.spreadsheetId}
          message={data.message}
          isRetrying={isValidating}
          onRetry={() => void refreshTenders()}
        />
      </StatusCardWithBackLink>
    );
  }

  const hasTradeNameData = data.items.some((item) =>
    Boolean(item.tradeName?.trim()),
  );
  const showChemicalColumns = effectivePreset === 'hcxn' || hasTradeNameData;

  const hasExtraFilters =
    selectedPart !== 'ALL' ||
    selectedSupplier !== 'ALL' ||
    percentThreshold.trim() !== '' ||
    searchValue.trim() !== '';

  const resetFilters = () => {
    setSelectedPart('ALL');
    setSelectedSupplier('ALL');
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
        fileName: `De_xuat_goi_thau_${meta.filePrefix}_${dateStamp}.xlsx`,
        sheetName: 'DeXuatThau',
        columns: showChemicalColumns
          ? PROPOSED_CHEMICAL_TENDERS_EXCEL_COLUMNS
          : PROPOSED_TENDERS_EXCEL_COLUMNS,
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
          fileName: `Danh_muc_rut_gon_${meta.filePrefix}_${dateStamp}.xlsx`,
          sheetName: 'DanhMucRutGon',
          columns: showChemicalColumns
            ? SLIM_CHEMICAL_CATALOG_EXCEL_COLUMNS
            : SLIM_CATALOG_EXCEL_COLUMNS,
          rows: rowsToExport,
        });
      } else {
        await exportRowsToXlsx({
          fileName: `Danh_muc_theo_doi_thau_${meta.filePrefix}_${dateStamp}.xlsx`,
          sheetName: 'TheoDoiThau',
          columns: showChemicalColumns
            ? FULL_CHEMICAL_TENDERS_EXCEL_COLUMNS
            : FULL_TENDERS_EXCEL_COLUMNS,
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
            {meta.pageTitle}
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            {meta.pageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCustom ? (
            <Link
              href="/tenders/list"
              className={buttonVariants({ variant: 'outline' })}
            >
              Danh sách gói thầu
            </Link>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={isValidating}
            onClick={handleRefreshAll}
          >
            <RefreshCwIcon
              className={isValidating ? 'animate-spin' : undefined}
            />
            Làm mới dữ liệu
          </Button>
        </div>
      </div>

      <div
        data-feedback-region={meta.kpiRegion}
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
          title={meta.kpiItemsTitle}
          value={`${formatVnNumber(data.kpis.totalItems)} mã`}
          subtitle={meta.kpiItemsSubtitle}
          icon={<FileSpreadsheetIcon className="size-4" />}
          tone="default"
        />
      </div>

      <TendersCharts
        contracts={data.contracts}
        items={data.items}
        feedbackRegion={meta.chartsRegion}
        showMonthlyInvoices={showMonthlyInvoices}
        monthlyInvoices={monthlyInvoices}
        monthlyInvoicesLoading={monthlyInvoicesLoading}
      />

      {data.contracts.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {data.contracts.map((contract) => {
            const usesSupplierFilter =
              effectivePreset === 'hcxn' || !contract.partCode;
            const isSelected = usesSupplierFilter
              ? selectedSupplier === contract.supplier
              : selectedPart === contract.partCode;
            const badgeLabel = contract.partCode || `Gói #${contract.stt}`;

            return (
              <Card
                key={`${contract.stt}-${contract.partCode}-${contract.supplier}`}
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
                      onClick={() => {
                        if (usesSupplierFilter) {
                          setSelectedSupplier((prev) =>
                            prev === contract.supplier
                              ? 'ALL'
                              : contract.supplier,
                          );
                        } else {
                          setSelectedPart((prev) =>
                            prev === contract.partCode
                              ? 'ALL'
                              : contract.partCode,
                          );
                        }
                      }}
                      className="text-left"
                    >
                      <Badge variant={isSelected ? 'default' : 'outline'}>
                        {badgeLabel}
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
                  {contract.tenderName &&
                  contract.partTitle &&
                  contract.tenderName !== contract.partTitle ? (
                    <p className="line-clamp-1 text-[11px] text-muted-foreground">
                      {contract.tenderName}
                    </p>
                  ) : null}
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
                  <div className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">
                      {(() => {
                        const decisionRef =
                          contract.hospitalAwardDecision ||
                          contract.awardDecision;
                        if (decisionRef) {
                          return decisionRef.toUpperCase().startsWith('QĐ')
                            ? decisionRef
                            : `QĐ ${decisionRef}`;
                        }
                        return contract.contractNumber
                          ? `HĐ ${contract.contractNumber}`
                          : 'QĐ -';
                      })()}
                    </span>
                    <span className="shrink-0">
                      {formatVnDate(contract.signedDate)}
                    </span>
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
          columns={
            showChemicalColumns
              ? CHEMICAL_TENDER_CHECKLIST_COLUMNS
              : TENDER_CHECKLIST_COLUMNS
          }
          getRowId={(row) => row.rowKey}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          searchPlaceholder={meta.searchPlaceholder}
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
                variant="default"
                size="sm"
                disabled={isExporting || selectedExportRows.length === 0}
                onClick={() => setIsConfirmDialogOpen(true)}
              >
                <CheckCircle2Icon />
                Xác nhận gọi hàng ({selectedExportRows.length})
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
      <ConfirmOrderDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
        category={effectivePreset === 'hcxn' ? 'HCXN' : 'VTTH'}
        items={selectedExportRows}
        showChemicalColumns={showChemicalColumns}
        filePrefix={meta.filePrefix}
      />
    </div>
  );
}
