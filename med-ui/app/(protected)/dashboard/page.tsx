'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CheckCircle2Icon,
  LockIcon,
  RefreshCwIcon,
  TrendingUpIcon,
  WarehouseIcon,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import useSWR from 'swr';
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
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { useAuthMe } from '@/hooks/use-auth-me';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import { BUSINESS_MODULE_SCREENS } from '@/lib/nav/screens';
import type {
  MainWarehouseResponse,
  RetailWarehouseResponse,
  ScreenPermission,
  TendersResponse,
} from '@/services/types';

const OVERVIEW_CHART_CONFIG = {
  value: {
    label: 'Giá trị (VNĐ)',
  },
} satisfies ChartConfig;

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
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <LockIcon className="size-3.5" aria-label="Chưa có quyền" />
      Chưa có quyền
    </Badge>
  );
}

export default function DashboardPage() {
  const { authMe, isValidating, refreshPermissions } = useAuthMe();
  // Subscribe only to already-cached module responses so /dashboard never fires
  // unrequested spreadsheet fetches on initial mount.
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

  const comparisonData = useMemo(() => {
    return [
      {
        module: 'Tồn Kho Chính',
        value: mainKpis?.totalClosingValueVnd ?? 0,
        fill: 'var(--chart-1)',
      },
      {
        module: 'Tồn Kho Lẻ',
        value: retailKpis?.totalClosingValueVnd ?? 0,
        fill: 'var(--chart-2)',
      },
      {
        module: 'Sử dụng Kho Lẻ',
        value: retailKpis?.totalUsageValueVnd ?? 0,
        fill: 'var(--chart-3)',
      },
      {
        module: 'Hợp đồng VTTH',
        value: tenderKpis?.totalContractValueVnd ?? 0,
        fill: 'var(--chart-4)',
      },
      {
        module: 'Hợp đồng HCXN',
        value: chemicalKpis?.totalContractValueVnd ?? 0,
        fill: 'var(--chart-5)',
      },
    ];
  }, [mainKpis, retailKpis, tenderKpis, chemicalKpis]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Xin chào, {authMe?.user.name || authMe?.user.email || 'Nhân viên kho'}
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Tổng quan số liệu tồn kho liên tuyến, tiến độ gói thầu và trạng thái
            quyền truy cập Google Spreadsheets.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isValidating}
          onClick={() => void refreshPermissions()}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Kiểm tra lại quyền
        </Button>
      </div>

      <div
        data-feedback-region="Thẻ KPI Tổng Quan"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiStatCard
          title="Tồn kho chính"
          value={
            mainKpis
              ? formatVnCurrency(mainKpis.totalClosingValueVnd)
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
            retailKpis
              ? formatVnCurrency(retailKpis.totalUsageValueVnd)
              : '—'
          }
          subtitle={
            retailKpis
              ? `Tồn cuối: ${formatVnCurrency(retailKpis.totalClosingValueVnd)}`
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
