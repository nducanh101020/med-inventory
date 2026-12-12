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
  amount: {
    label: 'Giá trị sử dụng',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const CATEGORY_CHART_CONFIG = {
  amount: {
    label: 'Giá trị sử dụng',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export interface DepartmentUsageDatum {
  dept: string;
  fullDept: string;
  categoryCount: number;
  amount: number;
}

function truncateLabel(value: string, maxLength = 20): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

function formatCompactVndTick(value: number): string {
  if (value >= 1_000_000) {
    return `${Math.round(value / 1_000_000)}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}K`;
  }
  return formatVnNumber(value);
}

/**
 * Aggregates department consumption from `XNT_KHOLE` items:
 * counts distinct `idVt` entries used (> 0) and sums `qty * unitPriceVnd`
 * instead of summing quantities across incompatible units (`đv`).
 */
export function buildDepartmentUsageSummary(
  items: RetailStockItem[],
  departments: string[],
  limit = 6,
): DepartmentUsageDatum[] {
  const accumulators = new Map<
    string,
    { itemKeys: Set<string>; amount: number }
  >();
  for (const dept of departments) {
    accumulators.set(dept, { itemKeys: new Set<string>(), amount: 0 });
  }

  for (const item of items) {
    const normalizedId = item.idVt.trim().toUpperCase();
    const itemKey = normalizedId || item.rowKey;
    const unitPrice = item.unitPriceVnd ?? 0;

    for (const [dept, qty] of Object.entries(item.departments)) {
      if (qty <= 0) {
        continue;
      }
      let entry = accumulators.get(dept);
      if (!entry) {
        entry = { itemKeys: new Set<string>(), amount: 0 };
        accumulators.set(dept, entry);
      }
      entry.itemKeys.add(itemKey);
      entry.amount += qty * unitPrice;
    }
  }

  return Array.from(accumulators.entries())
    .map(([dept, entry]) => ({
      dept: truncateLabel(dept, 16),
      fullDept: dept,
      categoryCount: entry.itemKeys.size,
      amount: entry.amount,
    }))
    .filter((entry) => entry.categoryCount > 0 || entry.amount > 0)
    .sort(
      (a, b) =>
        b.amount - a.amount ||
        b.categoryCount - a.categoryCount ||
        a.fullDept.localeCompare(b.fullDept, 'vi'),
    )
    .slice(0, limit);
}

export function DepartmentUsageTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: DepartmentUsageDatum }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }
  const datum = payload[0]?.payload;
  if (!datum) {
    return null;
  }

  return (
    <div className="grid min-w-44 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-2 text-xs shadow-xl">
      <div className="font-medium text-foreground">{datum.fullDept}</div>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Danh mục đã dùng</span>
          <span className="font-mono font-medium text-foreground tabular-nums">
            {formatVnNumber(datum.categoryCount)} danh mục
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
              style={{ backgroundColor: 'var(--chart-2)' }}
            />
            Giá trị sử dụng
          </span>
          <span className="font-mono font-medium text-foreground tabular-nums">
            {formatVnCurrency(datum.amount)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RetailWarehouseCharts({
  items,
  departments,
}: {
  items: RetailStockItem[];
  departments: string[];
}) {
  const departmentUsage = useMemo(
    () => buildDepartmentUsageSummary(items, departments),
    [items, departments],
  );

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
            Top 6 Khoa/Phòng theo giá trị sử dụng và số danh mục (VNĐ)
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
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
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
                  tickFormatter={(val) => formatCompactVndTick(Number(val))}
                />
                <ChartTooltip content={<DepartmentUsageTooltip />} />
                <Bar
                  dataKey="amount"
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
