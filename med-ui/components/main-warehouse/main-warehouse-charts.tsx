'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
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
import type { MainWarehouseItem, MainWarehouseKpis } from '@/services/types';

const EXPIRY_CHART_CONFIG = {
  count: {
    label: 'Số mặt hàng',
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
  kpis,
}: {
  items: MainWarehouseItem[];
  kpis: MainWarehouseKpis;
}) {
  const expiryData = useMemo(() => {
    const safeCount = Math.max(
      0,
      kpis.totalItems -
        kpis.expiredCount -
        kpis.critical3mCount -
        kpis.warning6mCount,
    );
    return [
      {
        status: 'Hết hạn',
        count: kpis.expiredCount,
        fill: 'var(--chart-5)',
      },
      {
        status: 'Cận ≤ 3T',
        count: kpis.critical3mCount,
        fill: 'var(--status-critical)',
      },
      {
        status: 'Cận 3–6T',
        count: kpis.warning6mCount,
        fill: 'var(--chart-3)',
      },
      {
        status: 'An toàn',
        count: safeCount,
        fill: 'var(--chart-4)',
      },
    ];
  }, [kpis]);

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
          <CardTitle className="text-base">Phân bổ cảnh báo hạn dùng</CardTitle>
          <CardDescription>
            Số lượng mặt hàng theo ngưỡng hạn sử dụng gần nhất
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={EXPIRY_CHART_CONFIG}
            className="h-[220px] w-full"
          >
            <BarChart
              data={expiryData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="status"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={(val) => formatVnNumber(Number(val))}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(val) => `${formatVnNumber(Number(val))} mã`}
                  />
                }
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {expiryData.map((entry) => (
                  <Cell key={entry.status} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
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
