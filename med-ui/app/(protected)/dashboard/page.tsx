'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CheckCircle2Icon,
  LockIcon,
  RefreshCwIcon,
  TrendingUpIcon,
  WarehouseIcon,
} from 'lucide-react';
// Legacy module scale bar chart imports (temporarily hidden on /dashboard):
// import { useMemo } from 'react';
// import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import useSWR from 'swr';
import { DashboardOverviewCharts } from '@/components/dashboard/dashboard-overview-charts';
import { KpiStatCard } from '@/components/shared/kpi-stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
// import {
//   ChartContainer,
//   ChartTooltip,
//   ChartTooltipContent,
//   type ChartConfig,
// } from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { useAuthMe } from '@/hooks/use-auth-me';
import { useDashboardOverview } from '@/hooks/use-dashboard-overview';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import { BUSINESS_MODULE_SCREENS } from '@/lib/nav/screens';
import type {
  MainWarehouseResponse,
  RetailWarehouseResponse,
  ScreenPermission,
  TendersResponse,
} from '@/services/types';

// const OVERVIEW_CHART_CONFIG = {
//   value: {
//     label: 'Giá trị (VNĐ)',
//   },
// } satisfies ChartConfig;

// Legacy BAO_CAO_TOAN_VIEN period formatter (commented out per dashboard redesign):
// function formatPeriodDate(isoDate: string | null | undefined): string {
//   if (!isoDate) {
//     return '—';
//   }
//   const parts = isoDate.split('-');
//   return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
// }

function renderPermissionBadge(permission: ScreenPermission | undefined) {
  if (!permission) {
    return <Badge variant="outline">Đang kiểm tra</Badge>;
  }
  if (permission.status === 'granted') {
    return (
      <Badge variant="secondary" className="gap-1">
        <CheckCircle2Icon className="size-3.5 text-status-ok" />
        Đã cấp quyền
      </Badge>
    );
  }
  if (permission.reason === 'NOT_CONFIGURED') {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Chưa cấu hình
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <LockIcon className="size-3.5" aria-label="Chưa có quyền" />
      Chưa có quyền
    </Badge>
  );
}

export default function DashboardPage() {
  const { authMe, isValidating, refreshPermissions } = useAuthMe();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const overview = useDashboardOverview({ from: fromDate, to: toDate });

  // Subscribe only to already-cached module responses so /dashboard preserves
  // cached module KPIs without triggering redundant module fetches.
  const mainQuery = useSWR<MainWarehouseResponse>('/main-warehouse', null);
  const retailQuery = useSWR<RetailWarehouseResponse>(
    '/retail-warehouse',
    null,
  );
  const tendersQuery = useSWR<TendersResponse>('/tenders', null);
  const chemicalTendersQuery = useSWR<TendersResponse>(
    '/tenders/chemicals',
    null,
  );

  const mainKpis =
    mainQuery.data?.status === 'OK' ? mainQuery.data.kpis : null;
  const retailKpis =
    retailQuery.data?.status === 'OK' ? retailQuery.data.kpis : null;
  const tenderKpis =
    tendersQuery.data?.status === 'OK' ? tendersQuery.data.kpis : null;
  const chemicalKpis =
    chemicalTendersQuery.data?.status === 'OK'
      ? chemicalTendersQuery.data.kpis
      : null;

  // Legacy BAO_CAO_TOAN_VIEN totals fallback (commented out per dashboard redesign):
  // const hospitalTotals =
  //   overview.data?.hospitalReport?.status === 'OK'
  //     ? overview.data.hospitalReport.totals
  //     : null;

  const resolvedMainClosingVnd = mainKpis?.totalClosingValueVnd ?? null;
  const resolvedRetailUsageVnd = retailKpis?.totalUsageValueVnd ?? null;
  const resolvedRetailClosingVnd = retailKpis?.totalClosingValueVnd ?? null;

  // Legacy module scale comparison chart data (temporarily hidden on /dashboard):
  // const comparisonData = useMemo(() => {
  //   return [
  //     {
  //       module: 'Tồn Kho Chính',
  //       value: resolvedMainClosingVnd ?? 0,
  //       fill: 'var(--chart-1)',
  //     },
  //     {
  //       module: 'Tồn Kho Lẻ',
  //       value: resolvedRetailClosingVnd ?? 0,
  //       fill: 'var(--chart-2)',
  //     },
  //     {
  //       module: 'Sử dụng Kho Lẻ',
  //       value: resolvedRetailUsageVnd ?? 0,
  //       fill: 'var(--chart-3)',
  //     },
  //     {
  //       module: 'Hợp đồng VTTH',
  //       value: tenderKpis?.totalContractValueVnd ?? 0,
  //       fill: 'var(--chart-4)',
  //     },
  //     {
  //       module: 'Hợp đồng HCXN',
  //       value: chemicalKpis?.totalContractValueVnd ?? 0,
  //       fill: 'var(--chart-5)',
  //     },
  //   ];
  // }, [
  //   resolvedMainClosingVnd,
  //   resolvedRetailClosingVnd,
  //   resolvedRetailUsageVnd,
  //   tenderKpis,
  //   chemicalKpis,
  // ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">
              Xin chào,{' '}
              {authMe?.user.name || authMe?.user.email || 'Nhân viên kho'}
            </h2>
            {/* Legacy BAO_CAO_TOAN_VIEN period badge (commented out per dashboard redesign):
            {hospitalTotals?.periodFrom || hospitalTotals?.periodTo ? (
              <Badge variant="secondary" className="tabular-nums">
                Kỳ BAO_CAO_TOAN_VIEN:{' '}
                {formatPeriodDate(hospitalTotals.periodFrom)} –{' '}
                {formatPeriodDate(hospitalTotals.periodTo)}
              </Badge>
            ) : null}
            */}
          </div>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Tổng quan thực trạng sử dụng vật tư, hóa chất toàn bệnh viện, đối
            chiếu Kho Chính – Kho Lẻ và tiến độ gói thầu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="dashboard-from" className="text-muted-foreground">
              Từ ngày
            </label>
            <Input
              id="dashboard-from"
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-8 w-36"
            />
            <label htmlFor="dashboard-to" className="text-muted-foreground">
              Đến ngày
            </label>
            <Input
              id="dashboard-to"
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-8 w-36"
            />
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={overview.isValidating || overview.isLoading}
            onClick={() => void overview.refreshOverview()}
          >
            <RefreshCwIcon
              data-icon="inline-start"
              className={
                overview.isValidating || overview.isLoading
                  ? 'animate-spin'
                  : undefined
              }
            />
            Làm mới
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isValidating}
            onClick={() => void refreshPermissions()}
          >
            <RefreshCwIcon
              data-icon="inline-start"
              className={isValidating ? 'animate-spin' : undefined}
            />
            Kiểm tra lại quyền
          </Button>
        </div>
      </div>

      {overview.isInvalidRange ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          Khoảng ngày lọc không hợp lệ: &quot;Từ ngày&quot; phải nhỏ hơn hoặc
          bằng &quot;Đến ngày&quot;.
        </div>
      ) : null}

      <div
        data-feedback-region="Thẻ KPI Tổng Quan"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiStatCard
          title="Tồn kho chính"
          value={
            resolvedMainClosingVnd !== null
              ? formatVnCurrency(resolvedMainClosingVnd)
              : '—'
          }
          subtitle={
            mainKpis
              ? `${formatVnNumber(mainKpis.totalItems)} mã vật tư đang theo dõi`
              : 'Đang tải hoặc chưa cấp quyền Kho Chính'
          }
          icon={<WarehouseIcon className="size-4" />}
          tone="primary"
        />
        <KpiStatCard
          title="Tiêu thụ Kho Lẻ"
          value={
            resolvedRetailUsageVnd !== null
              ? formatVnCurrency(resolvedRetailUsageVnd)
              : '—'
          }
          subtitle={
            resolvedRetailClosingVnd !== null
              ? `Tồn cuối: ${formatVnCurrency(resolvedRetailClosingVnd)}`
              : 'Đang tải hoặc chưa cấp quyền Kho Lẻ'
          }
          icon={<TrendingUpIcon className="size-4" />}
          tone="warning"
        />
        <KpiStatCard
          title="Tổng giá trị Gói thầu"
          value={
            tenderKpis
              ? formatVnCurrency(tenderKpis.totalContractValueVnd)
              : '—'
          }
          subtitle={
            tenderKpis
              ? `${formatVnNumber(tenderKpis.totalPackages)} phần · ${formatVnNumber(tenderKpis.totalItems)} mã VTTH`
              : 'Đang tải hoặc chưa cấp quyền Thầu'
          }
          icon={<BriefcaseIcon className="size-4" />}
          tone="ok"
        />
        <KpiStatCard
          title="Gói thầu Hóa chất XN"
          value={
            chemicalKpis
              ? formatVnCurrency(chemicalKpis.totalContractValueVnd)
              : '—'
          }
          subtitle={
            chemicalKpis
              ? `${formatVnNumber(chemicalKpis.totalPackages)} gói · ${formatVnNumber(chemicalKpis.totalItems)} mã HCXN`
              : 'Đang tải hoặc chưa cấp quyền HCXN'
          }
          icon={<BriefcaseIcon className="size-4" />}
          tone="primary"
        />
      </div>

      {/* Legacy BAO_CAO_TOAN_VIEN 4 summary cards (commented out per dashboard redesign)
      {hospitalTotals ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border bg-card px-4 py-3 text-xs shadow-xs">
            <div className="text-muted-foreground">Tồn đầu kỳ toàn viện</div>
            <div className="mt-1 text-base font-semibold tabular-nums">
              {formatVnCurrency(hospitalTotals.openTotalVnd)}
            </div>
            <div className="text-muted-foreground tabular-nums">
              KC: {formatVnCurrency(hospitalTotals.openMainVnd)} · KL:{' '}
              {formatVnCurrency(hospitalTotals.openRetailVnd)}
            </div>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3 text-xs shadow-xs">
            <div className="text-muted-foreground">Nhập mới từ Công ty</div>
            <div className="mt-1 text-base font-semibold tabular-nums">
              {formatVnCurrency(hospitalTotals.inboundVnd)}
            </div>
            <div className="text-muted-foreground tabular-nums">
              Luân chuyển KC → KL:{' '}
              {formatVnCurrency(hospitalTotals.internalTransferVnd)}
            </div>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3 text-xs shadow-xs">
            <div className="text-muted-foreground">
              Tổng sử dụng toàn viện
            </div>
            <div className="mt-1 text-base font-semibold tabular-nums">
              {formatVnCurrency(hospitalTotals.totalUsageVnd)}
            </div>
            <div className="text-muted-foreground tabular-nums">
              KC xuất KP: {formatVnCurrency(hospitalTotals.outboundMainVnd)} ·
              KL: {formatVnCurrency(hospitalTotals.outboundRetailVnd)}
            </div>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3 text-xs shadow-xs">
            <div className="text-muted-foreground">Tồn cuối kỳ toàn viện</div>
            <div className="mt-1 text-base font-semibold tabular-nums">
              {formatVnCurrency(hospitalTotals.closeTotalVnd)}
            </div>
            <div className="text-muted-foreground tabular-nums">
              KC: {formatVnCurrency(hospitalTotals.closeMainVnd)} · KL:{' '}
              {formatVnCurrency(hospitalTotals.closeRetailVnd)}
            </div>
          </div>
        </div>
      ) : null}
      */}

      {overview.error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          Không thể tải báo cáo tổng quan:{' '}
          {overview.error instanceof Error
            ? overview.error.message
            : 'Lỗi kết nối API.'}
        </div>
      ) : null}

      {/* Legacy manual "Tải biểu đồ toàn viện" prompt card (replaced by auto-load on mount)
      {!overview.data && !overview.isLoading ? (
        <Card className="border-dashed shadow-xs">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <CardTitle className="text-base">
                Biểu đồ so sánh sử dụng vật tư, hóa chất toàn bệnh viện
              </CardTitle>
              <CardDescription>
                Bấm &quot;Tải biểu đồ toàn viện&quot; để tổng hợp dữ liệu từ
                BAO_CAO_TOAN_VIEN, XuatKho (Kho Chính) và nhap_su_dung kho le.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={overview.isValidating || overview.isLoading}
              onClick={handleLoadOrRefreshOverview}
            >
              Tải biểu đồ toàn viện
            </Button>
          </CardHeader>
        </Card>
      ) : null}
      */}

      <DashboardOverviewCharts
        crossDepartmentUsage={overview.data?.crossDepartmentUsage}
        monthlyDepartmentUsage={overview.data?.monthlyDepartmentUsage}
      />

      {/* Legacy "So sánh quy mô giá trị các phân hệ (VNĐ)" bar chart (commented out)
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            So sánh quy mô giá trị các phân hệ (VNĐ)
          </CardTitle>
          <CardDescription>
            Tổng hợp giá trị tồn kho chính, kho lẻ, mức tiêu thụ và hợp đồng
            gói thầu
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={OVERVIEW_CHART_CONFIG}
            className="h-[220px] w-full"
          >
            <BarChart
              data={comparisonData}
              margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="module"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) =>
                  Number(val) >= 1_000_000_000
                    ? `${(Number(val) / 1_000_000_000).toFixed(1)}B`
                    : Number(val) >= 1_000_000
                      ? `${Math.round(Number(val) / 1_000_000)}M`
                      : formatVnNumber(Number(val))
                }
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(val) => formatVnCurrency(Number(val))}
                  />
                }
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {comparisonData.map((entry) => (
                  <Cell key={entry.module} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
      */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {BUSINESS_MODULE_SCREENS.map((card) => {
          const permission = authMe?.permissions[card.permissionKey];
          return (
            <Card
              key={card.id}
              className="flex flex-col justify-between shadow-xs"
            >
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{card.headerTitle}</CardTitle>
                  {renderPermissionBadge(permission)}
                </div>
                <CardDescription className="max-w-[65ch]">
                  {card.subtitle}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {permission?.spreadsheetId ? (
                  <span className="font-mono break-all">
                    Sheet: {permission.spreadsheetId}
                  </span>
                ) : (
                  <span>Chưa cấu hình ID spreadsheet</span>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  variant={permission?.status === 'granted' ? 'default' : 'outline'}
                  size="sm"
                  className="w-full justify-between"
                  nativeButton={false}
                  render={<Link href={card.href} />}
                >
                  <span>Mở phân hệ</span>
                  <ArrowRightIcon className="size-4" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
