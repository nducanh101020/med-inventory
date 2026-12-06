'use client';

import {
  ActivityIcon,
  DownloadIcon,
  LayersIcon,
  RefreshCwIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { RetailHistoryDrawer } from '@/components/retail-warehouse/retail-history-drawer';
import { RetailWarehouseCharts } from '@/components/retail-warehouse/retail-warehouse-charts';
import {
  InventoryDataTable,
  SELECT_CONTROL_CLASS,
} from '@/components/shared/inventory-data-table';
import { KpiStatCard } from '@/components/shared/kpi-stat-card';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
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
import { useRetailWarehouse } from '@/hooks/use-retail-warehouse';
import {
  buildExportDateStamp,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type { RetailStockItem } from '@/services/types';
import {
  buildMatrixRetailExcelColumns,
  buildMatrixRowsWithSummary,
  COMPACT_RETAIL_EXCEL_COLUMNS,
  createRetailWarehouseColumns,
  getRetailSearchableText,
} from './retail-warehouse-config';

const RETAIL_LOADING_SKELETON = (
  <div className="flex flex-col gap-6">
    <div className="grid gap-4 md:grid-cols-4">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
    <Skeleton className="h-96 w-full" />
  </div>
);

export default function RetailWarehousePage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [hideZeroUsage, setHideZeroUsage] = useState(false);
  const [selectedItem, setSelectedItem] = useState<RetailStockItem | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);

  const {
    data,
    error,
    isInvalidRange,
    isLoading,
    isValidating,
    refreshRetailWarehouse,
  } = useRetailWarehouse({ from: fromDate, to: toDate });

  const columns = useMemo(
    () => createRetailWarehouseColumns((item) => setSelectedItem(item)),
    [],
  );

  const filteredItems = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    return data.items.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedDepartment !== 'ALL' &&
        (item.departments[selectedDepartment] ?? 0) <= 0
      ) {
        return false;
      }
      if (
        hideZeroUsage &&
        (item.retailUsedQty ?? 0) <= 0 &&
        item.totalAmountVnd <= 0
      ) {
        return false;
      }
      return true;
    });
  }, [data, selectedCategory, selectedDepartment, hideZeroUsage]);

  if (isLoading && !data) {
    return RETAIL_LOADING_SKELETON;
  }

  if (error && !data) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Không thể tải dữ liệu Kho Lẻ</CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'Lỗi kết nối med-api.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void refreshRetailWarehouse()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    if (!isInvalidRange) {
      return null;
    }
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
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
          <p role="alert" className="text-xs text-destructive">
            Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.
          </p>
        </div>
      </div>
    );
  }

  if (data.status === 'PERMISSION_DENIED') {
    return (
      <PermissionDeniedCard
        screenTitle="Quản Lý Kho Lẻ"
        spreadsheetId={data.spreadsheetId}
        message={data.message}
        isRetrying={isValidating}
        onRetry={() => void refreshRetailWarehouse()}
      />
    );
  }

  const hasFilters =
    fromDate !== '' ||
    toDate !== '' ||
    selectedCategory !== 'ALL' ||
    selectedDepartment !== 'ALL' ||
    hideZeroUsage ||
    searchValue.trim() !== '';

  const resetFilters = () => {
    setFromDate('');
    setToDate('');
    setSelectedCategory('ALL');
    setSelectedDepartment('ALL');
    setHideZeroUsage(false);
    setSearchValue('');
  };

  const handleExport = async (
    rowsToExport: RetailStockItem[],
    mode: 'compact' | 'matrix',
  ) => {
    setIsExporting(true);
    try {
      const dateStamp = buildExportDateStamp();
      if (mode === 'compact') {
        await exportRowsToXlsx({
          fileName: `KhoLe_BangGon_${dateStamp}.xlsx`,
          sheetName: 'KhoLeGon',
          columns: COMPACT_RETAIL_EXCEL_COLUMNS,
          rows: rowsToExport,
        });
      } else {
        await exportRowsToXlsx({
          fileName: `KhoLe_MaTranDayDu_${dateStamp}.xlsx`,
          sheetName: 'MaTranKhoLe',
          columns: buildMatrixRetailExcelColumns(data.kpis.departments),
          rows: buildMatrixRowsWithSummary(rowsToExport, data.kpis.departments),
        });
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất Excel Kho Lẻ thất bại.',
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
            Quản Lý Kho Lẻ (Xuất – Nhập – Tồn)
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Bấm vào tên vật tư để xem lịch sử xuất/hoàn theo ngày (Da liễu, RHM,
            TMH, Tủ trực) và phân bổ Khoa/Phòng.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isValidating || isInvalidRange}
          onClick={() => void refreshRetailWarehouse()}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Làm mới dữ liệu
        </Button>
      </div>

      <div
        data-feedback-region="Thẻ KPI Kho Lẻ"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiStatCard
          title="Tổng danh mục"
          value={`${formatVnNumber(data.kpis.totalItems)} mục`}
          subtitle={`${formatVnNumber(data.kpis.categories.length)} nhóm hàng · ${formatVnNumber(data.kpis.departments.length)} khoa/phòng`}
          icon={<LayersIcon className="size-4" />}
          tone="primary"
        />
        <KpiStatCard
          title="Tổng số lượng xuất"
          value={formatVnNumber(data.kpis.totalUsageQty)}
          subtitle="Tổng đơn vị xuất sử dụng tại kho lẻ"
          icon={<ActivityIcon className="size-4" />}
          tone="default"
        />
        <KpiStatCard
          title="Tổng giá trị sử dụng (VNĐ)"
          value={formatVnCurrency(data.kpis.totalUsageValueVnd)}
          subtitle="Giá trị tiêu hao theo kỳ đang lọc"
          icon={<TrendingUpIcon className="size-4" />}
          tone="warning"
        />
        <KpiStatCard
          title="Tổng giá trị tồn cuối"
          value={formatVnCurrency(data.kpis.totalClosingValueVnd)}
          subtitle="Giá trị tồn kho lẻ hiện tại"
          icon={<WalletIcon className="size-4" />}
          tone="ok"
        />
      </div>

      <RetailWarehouseCharts
        items={data.items}
        departments={data.kpis.departments}
      />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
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
        {isInvalidRange ? (
          <p role="alert" className="text-xs text-destructive">
            Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.
          </p>
        ) : null}
      </div>

      <InventoryDataTable
        data={filteredItems}
        columns={columns}
        getRowId={(row) => row.rowKey}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Tìm theo ID VT, tên vật tư, loại..."
        getSearchableText={getRetailSearchableText}
        renderExportActions={(visibleFilteredRows) => (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExporting || visibleFilteredRows.length === 0}
              onClick={() => void handleExport(visibleFilteredRows, 'compact')}
            >
              <DownloadIcon />
              Xuất bảng gọn
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isExporting || visibleFilteredRows.length === 0}
              onClick={() => void handleExport(visibleFilteredRows, 'matrix')}
            >
              <DownloadIcon />
              Xuất ma trận đầy đủ
            </Button>
          </>
        )}
        toolbarSlot={
          <>
            <select
              aria-label="Lọc theo Loại vật tư"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả loại vật tư</option>
              {data.kpis.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo Khoa Phòng"
              value={selectedDepartment}
              onChange={(event) => setSelectedDepartment(event.target.value)}
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả Khoa / Phòng</option>
              {data.kpis.departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-2 text-xs">
              <input
                type="checkbox"
                checked={hideZeroUsage}
                onChange={(event) => setHideZeroUsage(event.target.checked)}
              />
              <span>Ẩn mục chưa phát sinh (= 0)</span>
            </label>

            {hasFilters ? (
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

      <RetailHistoryDrawer
        selectedItem={selectedItem}
        departments={data.kpis.departments}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
