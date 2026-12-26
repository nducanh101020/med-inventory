'use client';

import Link from 'next/link';
import { RefreshCwIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type {
  MainDepartmentUsageResponse,
  MainWarehouseItem,
  MainWarehouseKpis,
} from '@/services/types';

const DEPT_USAGE_CHART_CONFIG = {
  supplyValueVnd: {
    label: 'Vật tư',
    color: 'var(--chart-1)',
  },
  instrumentValueVnd: {
    label: 'Y dụng cụ',
    color: 'var(--chart-3)',
  },
  chemicalValueVnd: {
    label: 'Hóa chất',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

const VALUE_CHART_CONFIG = {
  value: {
    label: 'Giá trị tồn',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

function truncateLabel(value: string, maxLength = 22): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

export function MainWarehouseCharts({
  items,
  departmentUsage,
  departmentUsageLoading = false,
  onRetryDepartmentUsage,
}: {
  items: MainWarehouseItem[];
  kpis?: MainWarehouseKpis;
  departmentUsage?: MainDepartmentUsageResponse;
  departmentUsageLoading?: boolean;
  onRetryDepartmentUsage?: () => void;
}) {
  const activeDepartments = useMemo(() => {
    if (
      !departmentUsage ||
      departmentUsage.status !== 'OK' ||
      !Array.isArray(departmentUsage.items)
    ) {
      return [];
    }
    return departmentUsage.items
      .filter((entry) => entry.totalValueVnd > 0)
      .slice(0, 8)
      .map((entry) => ({
        ...entry,
        shortName: truncateLabel(entry.department, 22),
      }));
  }, [departmentUsage]);

  const deptTotals =
    departmentUsage?.status === 'OK' && departmentUsage.totals
      ? departmentUsage.totals
      : null;

  const topValueItems = useMemo(() => {
    return [...items]
      .filter((item) => (item.closingValueVnd ?? 0) > 0)
      .sort((a, b) => (b.closingValueVnd ?? 0) - (a.closingValueVnd ?? 0))
      .slice(0, 6)
      .map((item) => ({
        name: truncateLabel(item.tenDungChung || item.maVt, 24),
        fullName: item.tenDungChung || item.maVt,
        value: item.closingValueVnd ?? 0,
      }));
  }, [items]);

  return (
    <div data-feedback-region="Biểu đồ Kho Chính" className="grid gap-4 lg:grid-cols-2">
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Tình hình sử dụng các khoa/phòng
          </CardTitle>
          <CardDescription>
            {deptTotals
              ? `Tổng cộng: ${formatVnCurrency(deptTotals.totalValueVnd)} · Nguồn BC_SU_DUNG_CAC_KHOA_KHO_CHINH (AA–AF)`
              : 'Giá trị sử dụng Vật tư, Y dụng cụ & Hóa chất theo Khoa/Phòng (BC_SU_DUNG_CAC_KHOA_KHO_CHINH)'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {departmentUsageLoading && !departmentUsage ? (
            <Skeleton className="h-[240px] w-full" />
          ) : departmentUsage &&
            departmentUsage.status !== 'OK' ? (
            <div className="flex h-[240px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-4 text-center">
              <p className="max-w-md text-xs text-muted-foreground">
                {departmentUsage.message}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {onRetryDepartmentUsage ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onRetryDepartmentUsage}
                  >
                    <RefreshCwIcon />
                    Thử lại
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  nativeButton={false}
                  render={<Link href="/settings" />}
                >
                  Cấu hình Sheet
                </Button>
              </div>
            </div>
          ) : activeDepartments.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              Chưa có dữ liệu sử dụng theo khoa/phòng.
            </div>
          ) : (
            <ChartContainer
              config={DEPT_USAGE_CHART_CONFIG}
              className="h-[240px] w-full"
            >
              <BarChart
                data={activeDepartments}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) =>
                    Number(val) >= 1_000_000
                      ? `${Math.round(Number(val) / 1_000_000)}M`
                      : formatVnNumber(Number(val))
                  }
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={136}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelKey="department"
                      formatter={(val) => formatVnCurrency(Number(val))}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="supplyValueVnd"
                  stackId="usage"
                  fill="var(--chart-1)"
                  maxBarSize={22}
                />
                <Bar
                  dataKey="instrumentValueVnd"
                  stackId="usage"
                  fill="var(--chart-3)"
                  maxBarSize={22}
                />
                <Bar
                  dataKey="chemicalValueVnd"
                  stackId="usage"
                  fill="var(--chart-4)"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Top vật tư giá trị tồn cao nhất
          </CardTitle>
          <CardDescription>
            Nhóm mặt hàng chiếm tỷ trọng vốn tồn kho lớn (VNĐ)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topValueItems.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Chưa có dữ liệu giá trị tồn kho.
            </div>
          ) : (
            <ChartContainer
              config={VALUE_CHART_CONFIG}
              className="h-[220px] w-full"
            >
              <BarChart
                data={topValueItems}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) =>
                    Number(val) >= 1_000_000
                      ? `${Math.round(Number(val) / 1_000_000)}M`
                      : formatVnNumber(Number(val))
                  }
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={136}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelKey="fullName"
                      formatter={(val) => formatVnCurrency(Number(val))}
                    />
                  }
                />
                <Bar
                  dataKey="value"
                  fill="var(--chart-1)"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
