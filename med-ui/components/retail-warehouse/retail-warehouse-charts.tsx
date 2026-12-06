'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type { RetailStockItem } from '@/services/types';

const DEPT_CHART_CONFIG = {
  qty: {
    label: 'Số lượng xuất',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const CATEGORY_CHART_CONFIG = {
  amount: {
    label: 'Giá trị sử dụng',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

function truncateLabel(value: string, maxLength = 20): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

export function RetailWarehouseCharts({
  items,
  departments,
}: {
  items: RetailStockItem[];
  departments: string[];
}) {
  const departmentUsage = useMemo(() => {
    const totals = new Map<string, number>();
    for (const dept of departments) {
      totals.set(dept, 0);
    }
    for (const item of items) {
      for (const [dept, qty] of Object.entries(item.departments)) {
        if (qty > 0) {
          totals.set(dept, (totals.get(dept) ?? 0) + qty);
        }
      }
    }
    return Array.from(totals.entries())
      .filter(([, qty]) => qty > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([dept, qty]) => ({
        dept: truncateLabel(dept, 16),
        fullDept: dept,
        qty,
      }));
  }, [items, departments]);

  const categoryAmount = useMemo(() => {
    const totals = new Map<string, number>();
    for (const item of items) {
      const cat = item.category?.trim() || 'Chưa phân loại';
      totals.set(cat, (totals.get(cat) ?? 0) + (item.totalAmountVnd || 0));
    }
    return Array.from(totals.entries())
      .filter(([, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([category, amount]) => ({
        category: truncateLabel(category, 20),
        fullCategory: category,
        amount,
      }));
  }, [items]);

  return (
    <div data-feedback-region="Biểu đồ Kho Lẻ" className="grid gap-4 lg:grid-cols-2">
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Top Khoa/Phòng tiêu thụ vật tư
          </CardTitle>
          <CardDescription>
            Tổng số lượng xuất kho lẻ theo từng Khoa/Phòng
          </CardDescription>
        </CardHeader>
        <CardContent>
          {departmentUsage.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Chưa có số liệu xuất theo Khoa/Phòng.
            </div>
          ) : (
            <ChartContainer
              config={DEPT_CHART_CONFIG}
              className="h-[220px] w-full"
            >
              <BarChart
                data={departmentUsage}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="dept"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => formatVnNumber(Number(val))}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelKey="fullDept"
                      formatter={(val) => `${formatVnNumber(Number(val))} đv`}
                    />
                  }
                />
                <Bar
                  dataKey="qty"
                  fill="var(--chart-2)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Giá trị sử dụng theo Nhóm hàng
          </CardTitle>
          <CardDescription>
            Phân bổ chi phí xuất kho lẻ theo nhóm vật tư (VNĐ)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categoryAmount.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Chưa có dữ liệu giá trị theo nhóm hàng.
            </div>
          ) : (
            <ChartContainer
              config={CATEGORY_CHART_CONFIG}
              className="h-[220px] w-full"
            >
              <BarChart
                data={categoryAmount}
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
                  dataKey="category"
                  width={132}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelKey="fullCategory"
                      formatter={(val) => formatVnCurrency(Number(val))}
                    />
                  }
                />
                <Bar
                  dataKey="amount"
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
