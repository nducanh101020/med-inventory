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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type {
  MonthlyInvoicesResponse,
  TenderContract,
  TenderItem,
} from '@/services/types';

const CONTRACT_CHART_CONFIG = {
  contractValue: {
    label: 'Giá trị HĐ',
    color: 'var(--chart-1)',
  },
  acceptedValue: {
    label: 'Đã nghiệm thu',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

const PROGRESS_CHART_CONFIG = {
  count: {
    label: 'Số mã VTTH',
  },
} satisfies ChartConfig;

const MONTHLY_INVOICE_CHART_CONFIG = {
  vtAmountVnd: {
    label: 'Vật tư (Hoá đơn VT)',
    color: 'var(--chart-1)',
  },
  hcAmountVnd: {
    label: 'Hóa chất (Hoá đơn HC)',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

function formatCompactCurrencyAxis(value: unknown): string {
  const num = Number(value);
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(1)}B`;
  }
  if (num >= 1_000_000) {
    return `${Math.round(num / 1_000_000)}M`;
  }
  return formatVnNumber(num);
}

function formatMonthLabel(monthIso: string): string {
  const [year, mm] = monthIso.split('-');
  return year && mm ? `${mm}/${year}` : monthIso;
}

export function TendersCharts({
  contracts,
  items,
  feedbackRegion = 'Biểu đồ Gói thầu',
  showMonthlyInvoices = false,
  monthlyInvoices,
  monthlyInvoicesLoading = false,
}: {
  contracts: TenderContract[];
  items: TenderItem[];
  feedbackRegion?: string;
  showMonthlyInvoices?: boolean;
  monthlyInvoices?: MonthlyInvoicesResponse;
  monthlyInvoicesLoading?: boolean;
}) {
  const contractChartData = useMemo(() => {
    return contracts.slice(0, 8).map((c) => ({
      partCode: c.partCode || `Gói #${c.stt}`,
      contractValue: c.contractValueVnd ?? 0,
      acceptedValue: c.acceptedValueVnd ?? 0,
    }));
  }, [contracts]);

  const progressDistribution = useMemo(() => {
    let zero = 0;
    let under50 = 0;
    let mid50to80 = 0;
    let over80 = 0;
    let unknown = 0;

    for (const item of items) {
      if (item.executedPercent === null || Number.isNaN(item.executedPercent)) {
        unknown += 1;
      } else if (item.executedPercent <= 0) {
        zero += 1;
      } else if (item.executedPercent < 50) {
        under50 += 1;
      } else if (item.executedPercent < 80) {
        mid50to80 += 1;
      } else {
        over80 += 1;
      }
    }

    return [
      { bucket: 'Chưa TH (0%)', count: zero, fill: 'var(--muted-foreground)' },
      { bucket: '< 50%', count: under50, fill: 'var(--chart-2)' },
      { bucket: '50–79%', count: mid50to80, fill: 'var(--chart-3)' },
      { bucket: '≥ 80%', count: over80, fill: 'var(--chart-5)' },
      ...(unknown > 0
        ? [{ bucket: 'Chưa rõ', count: unknown, fill: 'var(--border)' }]
        : []),
    ];
  }, [items]);

  return (
    <div data-feedback-region={feedbackRegion} className="grid gap-4 lg:grid-cols-2">
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Giá trị hợp đồng vs Nghiệm thu theo Phần
          </CardTitle>
          <CardDescription>
            So sánh quy mô gói thầu và giá trị đã nghiệm thu (VNĐ)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {contractChartData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Chưa có dữ liệu hợp đồng gói thầu.
            </div>
          ) : (
            <ChartContainer
              config={CONTRACT_CHART_CONFIG}
              className="h-[220px] w-full"
            >
              <BarChart
                data={contractChartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="partCode"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatCompactCurrencyAxis}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(val) => formatVnCurrency(Number(val))}
                    />
                  }
                />
                <Bar
                  dataKey="contractValue"
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="acceptedValue"
                  fill="var(--chart-4)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Phân bổ tiến độ thực hiện VTTH
          </CardTitle>
          <CardDescription>
            Số mã vật tư theo mức % đã thực hiện (nhóm ≥ 80% cần chú ý sắp hết
            hạn mức)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={PROGRESS_CHART_CONFIG}
            className="h-[220px] w-full"
          >
            <BarChart
              data={progressDistribution}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="bucket"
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
                {progressDistribution.map((entry) => (
                  <Cell key={entry.bucket} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {showMonthlyInvoices ? (
        <Card className="shadow-xs lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Số tiền nhập Vật tư &amp; Hóa chất theo tháng
            </CardTitle>
            <CardDescription>
              {monthlyInvoices?.status === 'OK' && monthlyInvoices.totals
                ? `Tổng VT: ${formatVnCurrency(monthlyInvoices.totals.vtAmountVnd)} · Tổng HC: ${formatVnCurrency(monthlyInvoices.totals.hcAmountVnd)} · Tổng cộng: ${formatVnCurrency(monthlyInvoices.totals.totalAmountVnd)}`
                : 'Tổng hợp giá trị hóa đơn nhập theo tháng từ Hoa don - VT và Hoá đơn HC'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {monthlyInvoicesLoading && !monthlyInvoices ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !monthlyInvoices ||
              !Array.isArray(monthlyInvoices.months) ||
              monthlyInvoices.months.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                Chưa có dữ liệu hóa đơn nhập VT / HC theo tháng.
              </div>
            ) : (
              <ChartContainer
                config={MONTHLY_INVOICE_CHART_CONFIG}
                className="h-[240px] w-full"
              >
                <BarChart
                  data={monthlyInvoices.months.map((m) => ({
                    ...m,
                    monthLabel: formatMonthLabel(m.month),
                  }))}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCompactCurrencyAxis}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(val) => formatVnCurrency(Number(val))}
                      />
                    }
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="vtAmountVnd"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="hcAmountVnd"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ChartContainer>
            )}

            {monthlyInvoices?.sources ? (
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {monthlyInvoices.sources.vt.status !== 'OK' &&
                monthlyInvoices.sources.vt.message ? (
                  <span>· VT: {monthlyInvoices.sources.vt.message}</span>
                ) : null}
                {monthlyInvoices.sources.hc.status !== 'OK' &&
                monthlyInvoices.sources.hc.message ? (
                  <span>· HC: {monthlyInvoices.sources.hc.message}</span>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
