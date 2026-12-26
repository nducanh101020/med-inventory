'use client';

import {
  AlertTriangleIcon,
  DownloadIcon,
  PackageIcon,
  PackageXIcon,
  RefreshCwIcon,
  WalletIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { MainHistoryDrawer } from '@/components/main-warehouse/main-history-drawer';
import { MainWarehouseCharts } from '@/components/main-warehouse/main-warehouse-charts';
import {
  InventoryDataTable,
  SELECT_CONTROL_CLASS,
} from '@/components/shared/inventory-data-table';
import { KpiStatCard } from '@/components/shared/kpi-stat-card';
import { NotConfiguredCard } from '@/components/shared/not-configured-card';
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
import {
  useMainDepartmentUsage,
  useMainMonthlyDepartmentReport,
  useMainWarehouse,
} from '@/hooks/use-main-warehouse';
import {
  buildExportDateStamp,
  exportMultiSheetXlsx,
  exportRowsToXlsx,
} from '@/lib/excel/export-xlsx';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import { mainWarehouseService } from '@/services/main-warehouse.service';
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
  MONTHLY_DEPT_DETAIL_EXCEL_COLUMNS,
  MONTHLY_DEPT_SUMMARY_EXCEL_COLUMNS,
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
  const isMainOk = data?.status === 'OK';
  const {
    data: departmentUsage,
    isLoading: departmentUsageLoading,
    refreshDepartmentUsage,
  } = useMainDepartmentUsage(isMainOk);

  const [selectedReportMonth, setSelectedReportMonth] = useState('');
  const { data: monthlyReport, refreshMonthlyReport } =
    useMainMonthlyDepartmentReport(selectedReportMonth || undefined, isMainOk);

  const [searchValue, setSearchValue] = useState('');
  const [selectedExpiry, setSelectedExpiry] = useState<
    'ALL' | ExpiryAlertStatus
  >('ALL');
  const [selectedStock, setSelectedStock] = useState<'ALL' | MainStockStatus>(
    'ALL',
  );
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortOption, setSortOption] = useState<MainSortOption>('default');
  const [selectedItem, setSelectedItem] = useState<MainWarehouseItem | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingMonthly, setIsExportingMonthly] = useState(false);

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
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      return true;
    });
    return sortMainItems(filtered, sortOption);
  }, [data, selectedExpiry, selectedStock, selectedCategory, sortOption]);

  /**
   * Danh sách loại vật tư suy ra từ dữ liệu đang tải (KPI Kho Chính không có
   * `categories[]` như Kho Lẻ). Mã không có trong danh mục có `category` rỗng
   * nên không sinh thêm lựa chọn.
   */
  const categoryOptions = useMemo(() => {
    if (!data || data.status !== 'OK') {
      return [];
    }
    return Array.from(
      new Set(data.items.map((item) => item.category).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [data]);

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

  if (data.status === 'NOT_CONFIGURED') {
    return (
      <NotConfiguredCard
        screenTitle="Quản Lý Kho Chính"
        message={data.message}
        isRetrying={isValidating}
        onRetry={() => void refreshMainWarehouse()}
      />
    );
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
    selectedCategory !== 'ALL' ||
    sortOption !== 'default' ||
    searchValue.trim() !== '';

  const resetFilters = () => {
    setSelectedExpiry('ALL');
    setSelectedStock('ALL');
    setSelectedCategory('ALL');
    setSortOption('default');
    setSearchValue('');
  };

  const availableReportMonths =
    monthlyReport?.status === 'OK' && Array.isArray(monthlyReport.availableMonths)
      ? monthlyReport.availableMonths
      : [];
  const effectiveReportMonth =
    selectedReportMonth ||
    (monthlyReport?.status === 'OK' ? (monthlyReport.selectedMonth ?? '') : '');

  const handleRefreshAll = () => {
    void Promise.all([
      refreshMainWarehouse(),
      refreshDepartmentUsage(),
      refreshMonthlyReport(),
    ]);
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

  const handleExportMonthlyReport = async () => {
    setIsExportingMonthly(true);
    try {
      const report =
        monthlyReport?.status === 'OK' &&
        Array.isArray(monthlyReport.summaryRows) &&
        (!effectiveReportMonth || monthlyReport.selectedMonth === effectiveReportMonth)
          ? monthlyReport
          : await mainWarehouseService.getMonthlyDepartmentReport({
              month: effectiveReportMonth || undefined,
            });

      if (report.status !== 'OK') {
        toast.error(report.message);
        return;
      }

      if (report.summaryRows.length === 0) {
        toast.error('Không có dữ liệu xuất khoa/phòng trong tháng đã chọn.');
        return;
      }

      const monthSlug = (report.selectedMonth || buildExportDateStamp()).replace(
        '-',
        '',
      );
      await exportMultiSheetXlsx({
        fileName: `KhoChinh_BaoCaoThang_KhoaPhong_${monthSlug}.xlsx`,
        sheets: [
          {
            sheetName: 'TongHop_KhoaPhong',
            columns: MONTHLY_DEPT_SUMMARY_EXCEL_COLUMNS,
            rows: report.summaryRows,
          },
          {
            sheetName: 'ChiTiet_MaVT',
            columns: MONTHLY_DEPT_DETAIL_EXCEL_COLUMNS,
            rows: report.detailRows,
          },
        ],
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Xuất báo cáo tháng sử dụng khoa/phòng thất bại.',
      );
    } finally {
      setIsExportingMonthly(false);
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
          onClick={handleRefreshAll}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Làm mới dữ liệu
        </Button>
      </div>

      <div
        data-feedback-region="Thẻ KPI Kho Chính"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiStatCard
          title="Tổng mặt hàng (TongHop)"
          value={`${formatVnNumber(data.kpis.totalItems)} mã`}
          subtitle="Bấm thẻ cảnh báo để lọc nhanh bảng bên dưới"
          icon={<PackageIcon className="size-4" />}
          tone="primary"
        />
        <KpiStatCard
          title="Tổng giá trị tồn kho"
          value={formatVnCurrency(data.kpis.totalClosingValueVnd)}
          subtitle="Tổng giá trị tồn cuối kỳ hiện tại"
          icon={<WalletIcon className="size-4" />}
          tone="default"
        />
        <KpiStatCard
          title="Hết hạn / Cận date ≤ 3 tháng"
          value={`${formatVnNumber(
            data.kpis.expiredCount + data.kpis.critical3mCount,
          )} mặt hàng`}
          subtitle={`Hết hạn: ${formatVnNumber(data.kpis.expiredCount)} · Cận ≤ 3T: ${formatVnNumber(data.kpis.critical3mCount)} · 3–6T: ${formatVnNumber(data.kpis.warning6mCount)}`}
          icon={<AlertTriangleIcon className="size-4" />}
          tone={
            data.kpis.expiredCount + data.kpis.critical3mCount > 0
              ? 'critical'
              : 'ok'
          }
          progressPercent={
            data.kpis.totalItems > 0
              ? ((data.kpis.expiredCount + data.kpis.critical3mCount) /
                  data.kpis.totalItems) *
                100
              : 0
          }
          active={selectedExpiry === 'CRITICAL_3M'}
          onClick={() =>
            setSelectedExpiry((prev) =>
              prev === 'CRITICAL_3M' ? 'ALL' : 'CRITICAL_3M',
            )
          }
        />
        <KpiStatCard
          title="Hết hàng (Tồn cuối = 0)"
          value={`${formatVnNumber(data.kpis.outOfStockCount)} mặt hàng`}
          subtitle={`Tồn thấp: ${formatVnNumber(data.kpis.lowStockCount)} mã`}
          icon={<PackageXIcon className="size-4" />}
          tone={data.kpis.outOfStockCount > 0 ? 'warning' : 'ok'}
          progressPercent={
            data.kpis.totalItems > 0
              ? (data.kpis.outOfStockCount / data.kpis.totalItems) * 100
              : 0
          }
          active={selectedStock === 'OUT_OF_STOCK'}
          onClick={() =>
            setSelectedStock((prev) =>
              prev === 'OUT_OF_STOCK' ? 'ALL' : 'OUT_OF_STOCK',
            )
          }
        />
      </div>

      <MainWarehouseCharts
        items={data.items}
        kpis={data.kpis}
        departmentUsage={departmentUsage}
        departmentUsageLoading={departmentUsageLoading}
        onRetryDepartmentUsage={() => void refreshDepartmentUsage()}
      />

      <InventoryDataTable
        data={filteredItems}
        columns={columns}
        getRowId={(row, index) => `${row.maVt}-${index}`}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Tìm theo Mã VT, Tên dùng chung, Tên thương mại..., Loại vật tư..."
        getSearchableText={getMainSearchableText}
        renderExportActions={(visibleFilteredRows) => (
          <div className="flex flex-wrap items-center gap-2">
            {availableReportMonths.length > 0 ? (
              <select
                aria-label="Chọn tháng báo cáo khoa phòng"
                value={effectiveReportMonth}
                onChange={(event) => setSelectedReportMonth(event.target.value)}
                className={SELECT_CONTROL_CLASS}
              >
                {availableReportMonths.map((month) => {
                  const [year, mm] = month.split('-');
                  return (
                    <option key={month} value={month}>
                      Tháng {mm}/{year}
                    </option>
                  );
                })}
              </select>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isExportingMonthly || availableReportMonths.length === 0}
              onClick={() => void handleExportMonthlyReport()}
            >
              <DownloadIcon />
              Xuất báo cáo tháng
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isExporting || visibleFilteredRows.length === 0}
              onClick={() => void handleExportMain(visibleFilteredRows)}
            >
              <DownloadIcon />
              Xuất Excel Kho Chính
            </Button>
          </div>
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
              aria-label="Lọc theo Loại vật tư"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả loại vật tư</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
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
