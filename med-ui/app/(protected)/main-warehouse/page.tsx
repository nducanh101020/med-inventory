'use client';

import { DownloadIcon, RefreshCwIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { MainHistoryDrawer } from '@/components/main-warehouse/main-history-drawer';
import {
  InventoryDataTable,
  SELECT_CONTROL_CLASS,
} from '@/components/shared/inventory-data-table';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMainWarehouse } from '@/hooks/use-main-warehouse';
import {
  buildExportDateStamp,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type {
  ExpiryAlertStatus,
  MainStockStatus,
  MainWarehouseItem,
} from '@/services/types';
import {
  createMainWarehouseColumns,
  EXPIRY_ALERT_META,
  getMainSearchableText,
  MAIN_WAREHOUSE_EXCEL_COLUMNS,
  type MainSortOption,
  sortMainItems,
  STOCK_STATUS_META,
} from './main-warehouse-config';

const MAIN_LOADING_SKELETON = (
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

export default function MainWarehousePage() {
  const { data, error, isLoading, isValidating, refreshMainWarehouse } =
    useMainWarehouse();

  const [searchValue, setSearchValue] = useState('');
  const [selectedExpiry, setSelectedExpiry] = useState<
    'ALL' | ExpiryAlertStatus
  >('ALL');
  const [selectedStock, setSelectedStock] = useState<'ALL' | MainStockStatus>(
    'ALL',
  );
  const [sortOption, setSortOption] = useState<MainSortOption>('default');
  const [selectedItem, setSelectedItem] = useState<MainWarehouseItem | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);

  const columns = useMemo(
    () => createMainWarehouseColumns((item) => setSelectedItem(item)),
    [],
  );

  const filteredItems = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    const filtered = data.items.filter((item) => {
      if (
        selectedExpiry !== 'ALL' &&
        item.expiryAlertStatus !== selectedExpiry
      ) {
        return false;
      }
      if (selectedStock !== 'ALL' && item.stockStatus !== selectedStock) {
        return false;
      }
      return true;
    });
    return sortMainItems(filtered, sortOption);
  }, [data, selectedExpiry, selectedStock, sortOption]);

  if (isLoading && !data) {
    return MAIN_LOADING_SKELETON;
  }

  if (error && !data) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Không thể tải dữ liệu Kho Chính</CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'Lỗi kết nối med-api.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void refreshMainWarehouse()}>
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
        screenTitle="Quản Lý Kho Chính"
        spreadsheetId={data.spreadsheetId}
        message={data.message}
        isRetrying={isValidating}
        onRetry={() => void refreshMainWarehouse()}
      />
    );
  }

  const hasFilters =
    selectedExpiry !== 'ALL' ||
    selectedStock !== 'ALL' ||
    sortOption !== 'default' ||
    searchValue.trim() !== '';

  const resetFilters = () => {
    setSelectedExpiry('ALL');
    setSelectedStock('ALL');
    setSortOption('default');
    setSearchValue('');
  };

  const handleExportMain = async (rowsToExport: MainWarehouseItem[]) => {
    setIsExporting(true);
    try {
      await exportRowsToXlsx({
        fileName: `KhoChinh_TongHop_${buildExportDateStamp()}.xlsx`,
        sheetName: 'TongHop',
        columns: MAIN_WAREHOUSE_EXCEL_COLUMNS,
        rows: rowsToExport,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Xuất Excel Kho Chính thất bại.',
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
            Quản Lý Kho Chính (Thẻ Kho Điện Tử)
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Bấm vào Tên dùng chung để xem chi tiết Lô date nhập kho (NhapKho)
            và lịch sử xuất kho (XuatKho).
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isValidating}
          onClick={() => void refreshMainWarehouse()}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Làm mới dữ liệu
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng mặt hàng (TongHop)</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnNumber(data.kpis.totalItems)} mã
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng giá trị tồn kho</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnCurrency(data.kpis.totalClosingValueVnd)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hết hạn / Cận date &le; 3 tháng</CardDescription>
            <CardTitle className="text-2xl font-semibold text-destructive tabular-nums">
              {formatVnNumber(
                data.kpis.expiredCount + data.kpis.critical3mCount,
              )}{' '}
              mặt hàng
            </CardTitle>
            <CardDescription className="text-xs tabular-nums">
              Hết hạn: {formatVnNumber(data.kpis.expiredCount)} · Cận &le; 3T:{' '}
              {formatVnNumber(data.kpis.critical3mCount)} · 3–6T:{' '}
              {formatVnNumber(data.kpis.warning6mCount)}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hết hàng (Tồn cuối = 0)</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatVnNumber(data.kpis.outOfStockCount)} mặt hàng
            </CardTitle>
            <CardDescription className="text-xs tabular-nums">
              Tồn thấp: {formatVnNumber(data.kpis.lowStockCount)}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <InventoryDataTable
        data={filteredItems}
        columns={columns}
        getRowId={(row, index) => `${row.maVt}-${index}`}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Tìm theo Mã VT, Tên dùng chung, Tên thương mại..."
        getSearchableText={getMainSearchableText}
        renderExportActions={(visibleFilteredRows) => (
          <Button
            type="button"
            size="sm"
            disabled={isExporting || visibleFilteredRows.length === 0}
            onClick={() => void handleExportMain(visibleFilteredRows)}
          >
            <DownloadIcon />
            Xuất Excel Kho Chính
          </Button>
        )}
        toolbarSlot={
          <>
            <select
              aria-label="Lọc theo Cảnh báo date"
              value={selectedExpiry}
              onChange={(event) =>
                setSelectedExpiry(
                  event.target.value as 'ALL' | ExpiryAlertStatus,
                )
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Cảnh báo date: Tất cả</option>
              {(
                Object.keys(EXPIRY_ALERT_META) as ExpiryAlertStatus[]
              ).map((key) => (
                <option key={key} value={key}>
                  {EXPIRY_ALERT_META[key].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo Trạng thái Tồn kho"
              value={selectedStock}
              onChange={(event) =>
                setSelectedStock(event.target.value as 'ALL' | MainStockStatus)
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tồn kho: Tất cả</option>
              {(Object.keys(STOCK_STATUS_META) as MainStockStatus[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {STOCK_STATUS_META[key].label}
                  </option>
                ),
              )}
            </select>

            <select
              aria-label="Sắp xếp nhanh"
              value={sortOption}
              onChange={(event) =>
                setSortOption(event.target.value as MainSortOption)
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="default">Sắp xếp mặc định</option>
              <option value="expiry-asc">Ưu tiên cận date nhất</option>
              <option value="closing-asc">Tồn cuối tăng dần</option>
              <option value="value-desc">Giá trị tồn giảm dần</option>
            </select>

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

      <MainHistoryDrawer
        selectedItem={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
