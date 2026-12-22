'use client';

import { useMemo, useState } from 'react';
import { InfoIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from 'recharts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatVnCurrency, formatVnNumber } from '@/lib/formatters/vn-format';
import type {
  CrossDepartmentUsageSummary,
  HospitalReportSection,
  MonthlyDepartmentUsageSummary,
} from '@/services/types';

// Legacy chart imports & configs (commented out per dashboard redesign):
// import { AlertTriangleIcon } from 'lucide-react';
// import { Bar, BarChart, Cell } from 'recharts';
// import { Badge } from '@/components/ui/badge';
//
// const TOP_USAGE_CHART_CONFIG = {
//   usageValueVnd: { label: 'Sử dụng toàn viện', color: 'var(--chart-1)' },
//   closingValueVnd: { label: 'Tồn cuối kỳ', color: 'var(--chart-4)' },
// } satisfies ChartConfig;
//
// const RETAIL_TOP_CONFIG = {
//   retailUsageValueVnd: { label: 'Sử dụng Kho Lẻ', color: 'var(--chart-2)' },
// } satisfies ChartConfig;
//
// const CLOSING_TOP_CONFIG = {
//   closingValueVnd: { label: 'Tồn cuối toàn viện', color: 'var(--chart-3)' },
// } satisfies ChartConfig;
//
// const MOVEMENT_CHART_CONFIG = {
//   itemCount: { label: 'Số mã danh mục', color: 'var(--chart-1)' },
// } satisfies ChartConfig;
//
// const DEPT_CHART_CONFIG = {
//   mainUsageValueVnd: { label: 'Kho Chính xuất KP', color: 'var(--chart-1)' },
//   retailUsageValueVnd: { label: 'Kho Lẻ xuất KP', color: 'var(--chart-2)' },
// } satisfies ChartConfig;

const TREND_CHART_CONFIG = {
  totalUsageValueVnd: { label: 'Tổng sử dụng/ngày', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const MONTHLY_CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

const DEFAULT_TOP_DEPARTMENTS = 5;

function formatMonthLabel(isoMonth: string): string {
  const parts = isoMonth.split('-');
  if (parts.length !== 2) {
    return isoMonth;
  }
  return `${parts[1]}/${parts[0]}`;
}

interface MonthlyTooltipEntry {
  department: string;
  color: string;
  valueKey: string;
  countKey: string;
}

interface MonthlyTooltipPayloadItem {
  dataKey?: string | number;
  payload?: Record<string, string | number>;
}

export function MonthlyDeptTooltipContent({
  active,
  payload,
  entries,
}: {
  active?: boolean;
  payload?: ReadonlyArray<MonthlyTooltipPayloadItem>;
  entries: ReadonlyArray<MonthlyTooltipEntry>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const row = payload[0]?.payload;
  if (!row) {
    return null;
  }

  const monthLabel = String(row.monthLabel ?? row.month ?? '');
  return (
    <div className="grid min-w-56 gap-2 rounded-lg border border-border/50 bg-background px-3 py-2 text-xs shadow-xl">
      <div className="font-medium">Tháng {monthLabel}</div>
      <div className="grid gap-1.5">
        {entries.map((entry) => {
          const usageValue = Number(row[entry.valueKey] ?? 0);
          const catalogCount = Number(row[entry.countKey] ?? 0);
          return (
            <div
              key={entry.valueKey}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground">
                  {entry.department}
                </span>
              </div>
              <div className="flex items-center gap-2 text-right font-mono tabular-nums">
                <span className="font-medium text-foreground">
                  {formatVnCurrency(usageValue)}
                </span>
                <span className="text-muted-foreground">
                  ({formatVnNumber(catalogCount)} danh mục)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// const WAREHOUSE_STAGE_CONFIG = {
//   mainValueVnd: { label: 'Kho Chính', color: 'var(--chart-1)' },
//   retailValueVnd: { label: 'Kho Lẻ', color: 'var(--chart-2)' },
// } satisfies ChartConfig;
//
// const CATEGORY_STAGE_CONFIG = {
//   inboundValueVnd: { label: 'Nhập công ty', color: 'var(--chart-3)' },
//   totalUsageValueVnd: { label: 'Sử dụng toàn viện', color: 'var(--chart-1)' },
//   closingValueVnd: { label: 'Tồn cuối kỳ', color: 'var(--chart-4)' },
// } satisfies ChartConfig;
//
// function truncateLabel(value: string, maxLength = 24): string {
//   if (value.length <= maxLength) {
//     return value;
//   }
//   return `${value.slice(0, maxLength - 1)}…`;
// }

function formatCompactVndTick(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1)}B`;
  }
  if (value >= 1_000_000) {
    return `${Math.round(value / 1_000_000)}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}K`;
  }
  return formatVnNumber(value);
}

function formatShortVnDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}`;
}

// function formatShare(percent: number): string {
//   return `${percent.toFixed(1).replace('.', ',')}%`;
// }
//
// const BUCKET_COLORS: Record<string, string> = {
//   ACTIVE_WITH_STOCK: 'var(--chart-4)',
//   ACTIVE_ZERO_STOCK: 'var(--status-critical)',
//   DORMANT_WITH_STOCK: 'var(--chart-3)',
//   INACTIVE_ZERO_ALL: 'var(--muted-foreground)',
// };

export function DashboardOverviewCharts({
  crossDepartmentUsage,
  monthlyDepartmentUsage,
}: {
  hospitalReport?: HospitalReportSection | undefined;
  crossDepartmentUsage: CrossDepartmentUsageSummary | undefined;
  monthlyDepartmentUsage?: MonthlyDepartmentUsageSummary | undefined;
}) {
  // Legacy BAO_CAO_TOAN_VIEN & cross-department bar chart memoized data (commented out):
  // const reportOk = hospitalReport?.status === 'OK' ? hospitalReport : null;
  //
  // const topUsageChartData = useMemo(() => {
  //   if (!reportOk) {
  //     return [];
  //   }
  //   return reportOk.topUsageItems.map((item) => ({
  //     ...item,
  //     label: `${item.idVt} · ${truncateLabel(item.name, 18)}`,
  //     fullLabel: `${item.idVt} — ${item.name}`,
  //   }));
  // }, [reportOk]);
  //
  // const topRetailChartData = useMemo(() => {
  //   if (!reportOk) {
  //     return [];
  //   }
  //   return reportOk.topRetailUsageItems.map((item) => ({
  //     ...item,
  //     label: `${item.idVt} · ${truncateLabel(item.name, 18)}`,
  //     fullLabel: `${item.idVt} — ${item.name}`,
  //   }));
  // }, [reportOk]);
  //
  // const topClosingChartData = useMemo(() => {
  //   if (!reportOk) {
  //     return [];
  //   }
  //   return reportOk.topClosingStockItems.map((item) => ({
  //     ...item,
  //     label: `${item.idVt} · ${truncateLabel(item.name, 18)}`,
  //     fullLabel: `${item.idVt} — ${item.name}`,
  //   }));
  // }, [reportOk]);
  //
  // const warehouseComparisonData = useMemo(() => {
  //   if (!reportOk) {
  //     return [];
  //   }
  //   const t = reportOk.totals;
  //   return [
  //     {
  //       stage: 'Tồn đầu kỳ',
  //       mainValueVnd: t.openMainVnd,
  //       retailValueVnd: t.openRetailVnd,
  //       totalValueVnd: t.openTotalVnd,
  //     },
  //     {
  //       stage: 'Nhập / Chuyển',
  //       mainValueVnd: t.inboundVnd,
  //       retailValueVnd: t.internalTransferVnd,
  //       totalValueVnd: t.inboundVnd,
  //     },
  //     {
  //       stage: 'Xuất sử dụng KP',
  //       mainValueVnd: t.outboundMainVnd,
  //       retailValueVnd: t.outboundRetailVnd,
  //       totalValueVnd: t.totalUsageVnd,
  //     },
  //     {
  //       stage: 'Tồn cuối kỳ',
  //       mainValueVnd: t.closeMainVnd,
  //       retailValueVnd: t.closeRetailVnd,
  //       totalValueVnd: t.closeTotalVnd,
  //     },
  //   ];
  // }, [reportOk]);
  //
  // const topDepartments = useMemo(() => {
  //   if (!crossDepartmentUsage) {
  //     return [];
  //   }
  //   return crossDepartmentUsage.departments.slice(0, 8).map((dept) => ({
  //     ...dept,
  //     shortDept: truncateLabel(dept.department, 16),
  //   }));
  // }, [crossDepartmentUsage]);

  const dailyTrendData = useMemo(() => {
    if (!crossDepartmentUsage) {
      return [];
    }
    return crossDepartmentUsage.dailyTrend.map((point) => ({
      ...point,
      shortDate: formatShortVnDate(point.date),
    }));
  }, [crossDepartmentUsage]);

  const monthlyDepartments = useMemo(
    () => monthlyDepartmentUsage?.departments ?? [],
    [monthlyDepartmentUsage],
  );
  const monthlyMonths = useMemo(
    () => monthlyDepartmentUsage?.months ?? [],
    [monthlyDepartmentUsage],
  );

  const defaultTop5Departments = useMemo(
    () =>
      monthlyDepartments
        .slice(0, DEFAULT_TOP_DEPARTMENTS)
        .map((dept) => dept.department),
    [monthlyDepartments],
  );

  const datasetSignature = useMemo(
    () =>
      monthlyDepartments
        .map((dept) => `${dept.department}:${dept.totalUsageValueVnd}`)
        .join('|'),
    [monthlyDepartments],
  );

  const [selectionState, setSelectionState] = useState<{
    signature: string;
    selected: string[];
  }>(() => ({
    signature: datasetSignature,
    selected: defaultTop5Departments,
  }));

  const activeDepartmentSet = useMemo(() => {
    const available = new Set(monthlyDepartments.map((d) => d.department));
    if (selectionState.signature !== datasetSignature) {
      return new Set(defaultTop5Departments);
    }
    return new Set(
      selectionState.selected.filter((dept) => available.has(dept)),
    );
  }, [
    monthlyDepartments,
    datasetSignature,
    defaultTop5Departments,
    selectionState,
  ]);

  const departmentConfigs = useMemo(
    () =>
      monthlyDepartments.map((dept, index) => ({
        series: dept,
        index,
        valueKey: `dept_${index}_vnd`,
        countKey: `dept_${index}_count`,
        color: MONTHLY_CHART_COLORS[index % MONTHLY_CHART_COLORS.length],
      })),
    [monthlyDepartments],
  );

  const activeSeriesConfigs = useMemo(
    () =>
      departmentConfigs.filter((cfg) =>
        activeDepartmentSet.has(cfg.series.department),
      ),
    [departmentConfigs, activeDepartmentSet],
  );

  const monthlyChartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {};
    for (const cfg of activeSeriesConfigs) {
      config[cfg.valueKey] = {
        label: cfg.series.department,
        color: cfg.color,
      };
    }
    return config;
  }, [activeSeriesConfigs]);

  const monthlyChartRows = useMemo(() => {
    if (monthlyMonths.length === 0) {
      return [];
    }
    return monthlyMonths.map((month, monthIndex) => {
      const row: Record<string, string | number> = {
        month,
        monthLabel: formatMonthLabel(month),
      };
      for (const cfg of departmentConfigs) {
        const point = cfg.series.points[monthIndex];
        row[cfg.valueKey] = point?.usageValueVnd ?? 0;
        row[cfg.countKey] = point?.catalogCount ?? 0;
      }
      return row;
    });
  }, [monthlyMonths, departmentConfigs]);

  const isTop5Selected = useMemo(
    () =>
      activeDepartmentSet.size === defaultTop5Departments.length &&
      defaultTop5Departments.every((dept) => activeDepartmentSet.has(dept)),
    [activeDepartmentSet, defaultTop5Departments],
  );

  const isAllSelected = useMemo(
    () =>
      monthlyDepartments.length > 0 &&
      activeDepartmentSet.size === monthlyDepartments.length,
    [activeDepartmentSet, monthlyDepartments],
  );

  const showDirectLabels =
    activeSeriesConfigs.length >= 1 && activeSeriesConfigs.length <= 2;

  function toggleDepartment(department: string) {
    const next = new Set(activeDepartmentSet);
    if (next.has(department)) {
      next.delete(department);
    } else {
      next.add(department);
    }
    setSelectionState({
      signature: datasetSignature,
      selected: Array.from(next),
    });
  }

  function selectTop5Departments() {
    setSelectionState({
      signature: datasetSignature,
      selected: defaultTop5Departments,
    });
  }

  function selectAllDepartments() {
    setSelectionState({
      signature: datasetSignature,
      selected: monthlyDepartments.map((d) => d.department),
    });
  }

  function clearAllDepartments() {
    setSelectionState({
      signature: datasetSignature,
      selected: [],
    });
  }

  return (
    <TooltipProvider delay={0}>
      <div className="flex flex-col gap-4">
        {monthlyDepartmentUsage ? (
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Tiêu thụ từng Khoa/Phòng theo từng tháng (Kho Chính —
                    XuatKho)
                  </CardTitle>
                  <CardDescription>
                    {monthlyDepartmentUsage.mainSourceStatus === 'OK'
                      ? `Tổng tiêu thụ kỳ lọc: ${formatVnCurrency(monthlyDepartmentUsage.totalUsageVnd)} · ${formatVnNumber(monthlyDepartmentUsage.totalCatalogCount)} danh mục (Mã VT duy nhất)`
                      : 'Biểu đồ đa tuyến theo dõi số tiền và số danh mục xuất sử dụng của từng Khoa/Phòng'}
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Thông tin nguồn dữ liệu biểu đồ tiêu thụ theo tháng"
                      />
                    }
                  >
                    <InfoIcon />
                  </TooltipTrigger>
                  <TooltipContent
                    side="left"
                    className="max-w-sm text-left leading-relaxed"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">
                        Nguồn dữ liệu biểu đồ tiêu thụ Khoa/Phòng theo tháng
                      </span>
                      <span>
                        • Sheet <strong>XuatKho</strong> (Kho Chính), đã loại
                        trừ <strong>Kho lẻ tây y</strong> và{' '}
                        <strong>Kho lẻ nội trú</strong>.
                      </span>
                      <span>
                        • Cột đọc: <strong>Ngày sử dụng</strong>,{' '}
                        <strong>Khoa phòng</strong>,{' '}
                        <strong>ID VT (Mã VT)</strong>,{' '}
                        <strong>Giá trị sử dụng</strong>.
                      </span>
                      <span>
                        • Công thức: Nhóm theo (Khoa, tháng MM/YYYY); Số tiền =
                        SUM(Giá trị sử dụng); Số danh mục = số Mã VT duy nhất
                        sau chuẩn hóa.
                      </span>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Alert>
                <InfoIcon />
                <AlertTitle>
                  Phạm vi số liệu Kho Chính (XuatKho)
                </AlertTitle>
                <AlertDescription>
                  Dữ liệu chỉ tổng hợp từ sheet <strong>XuatKho</strong> (Kho
                  Chính), đã loại trừ <strong>Luân chuyển nội bộ Kho Lẻ</strong>{' '}
                  (<strong>Kho lẻ tây y</strong>,{' '}
                  <strong>Kho lẻ nội trú</strong>) và chuẩn hóa tên Khoa/Phòng
                  rút gọn.
                </AlertDescription>
              </Alert>

              {monthlyDepartmentUsage.mainSourceStatus === 'NOT_CONFIGURED' ? (
                <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                  Chưa cấu hình spreadsheet Kho Chính (XuatKho) trong Cài đặt.
                </div>
              ) : monthlyDepartmentUsage.mainSourceStatus ===
                'PERMISSION_DENIED' ? (
                <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                  Tài khoản Google hiện tại chưa có quyền đọc spreadsheet Kho
                  Chính (XuatKho).
                </div>
              ) : monthlyMonths.length === 0 ||
                monthlyDepartments.length === 0 ? (
                <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                  Chưa có phát sinh xuất sử dụng theo Khoa/Phòng trong khoảng
                  thời gian đang chọn.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-muted-foreground">
                        Chọn Khoa/Phòng ({activeSeriesConfigs.length}/
                        {monthlyDepartments.length}):
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        variant={isTop5Selected ? 'default' : 'outline'}
                        onClick={selectTop5Departments}
                      >
                        Top 5
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant={isAllSelected ? 'default' : 'outline'}
                        onClick={selectAllDepartments}
                      >
                        Tất cả
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={activeSeriesConfigs.length === 0}
                        onClick={clearAllDepartments}
                      >
                        Bỏ chọn
                      </Button>
                    </div>
                    {showDirectLabels ? (
                      <Badge variant="secondary">
                        Đang hiển thị nhãn số trực tiếp trên điểm
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {departmentConfigs.map((cfg) => {
                      const isSelected = activeDepartmentSet.has(
                        cfg.series.department,
                      );
                      return (
                        <Button
                          key={cfg.series.department}
                          type="button"
                          size="xs"
                          variant={isSelected ? 'secondary' : 'outline'}
                          aria-pressed={isSelected}
                          onClick={() =>
                            toggleDepartment(cfg.series.department)
                          }
                        >
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? cfg.color
                                : 'var(--muted-foreground)',
                            }}
                          />
                          <span>{cfg.series.department}</span>
                        </Button>
                      );
                    })}
                  </div>

                  {activeSeriesConfigs.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                      Chọn ít nhất một Khoa/Phòng để hiển thị biểu đồ đường và
                      bảng số liệu.
                    </div>
                  ) : (
                    <>
                      <div
                        data-direct-labels={
                          showDirectLabels ? 'true' : 'false'
                        }
                      >
                        <ChartContainer
                          config={monthlyChartConfig}
                          className="h-[280px] w-full"
                        >
                          <LineChart
                            data={monthlyChartRows}
                            margin={{
                              top: showDirectLabels ? 24 : 12,
                              right: 16,
                              left: 0,
                              bottom: 0,
                            }}
                          >
                            <CartesianGrid
                              vertical={false}
                              strokeDasharray="3 3"
                            />
                            <XAxis
                              dataKey="monthLabel"
                              tickLine={false}
                              axisLine={false}
                              tickMargin={8}
                            />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(val) =>
                                formatCompactVndTick(Number(val))
                              }
                            />
                            <ChartTooltip
                              content={
                                <MonthlyDeptTooltipContent
                                  entries={activeSeriesConfigs.map((cfg) => ({
                                    department: cfg.series.department,
                                    color: cfg.color,
                                    valueKey: cfg.valueKey,
                                    countKey: cfg.countKey,
                                  }))}
                                />
                              }
                            />
                            {activeSeriesConfigs.map((cfg) => (
                              <Line
                                key={cfg.valueKey}
                                type="monotone"
                                dataKey={cfg.valueKey}
                                name={cfg.series.department}
                                stroke={cfg.color}
                                strokeWidth={2}
                                dot={{ r: 3.5, fill: cfg.color }}
                                activeDot={{ r: 5 }}
                              >
                                {showDirectLabels ? (
                                  <LabelList
                                    dataKey={cfg.valueKey}
                                    position="top"
                                    content={(props) => {
                                      const x = Number(props.x ?? 0);
                                      const y = Number(props.y ?? 0);
                                      const index =
                                        typeof props.index === 'number'
                                          ? props.index
                                          : -1;
                                      const row =
                                        index >= 0
                                          ? monthlyChartRows[index]
                                          : undefined;
                                      const count = row
                                        ? Number(row[cfg.countKey] ?? 0)
                                        : 0;
                                      const vnd = Number(props.value ?? 0);
                                      if (
                                        !Number.isFinite(x) ||
                                        !Number.isFinite(y)
                                      ) {
                                        return null;
                                      }
                                      return (
                                        <text
                                          x={x}
                                          y={y - 10}
                                          textAnchor="middle"
                                          className="fill-foreground text-[10px] font-medium"
                                        >
                                          {`${formatCompactVndTick(vnd)} · ${formatVnNumber(count)} DM`}
                                        </text>
                                      );
                                    }}
                                  />
                                ) : null}
                              </Line>
                            ))}
                          </LineChart>
                        </ChartContainer>
                      </div>

                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Khoa/Phòng</TableHead>
                            {monthlyMonths.map((month) => (
                              <TableHead key={month} className="text-right">
                                {formatMonthLabel(month)}
                              </TableHead>
                            ))}
                            <TableHead className="text-right">
                              Tổng kỳ
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeSeriesConfigs.map((cfg) => (
                            <TableRow key={cfg.series.department}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="size-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: cfg.color }}
                                  />
                                  <span>{cfg.series.department}</span>
                                </div>
                              </TableCell>
                              {cfg.series.points.map((point) => (
                                <TableCell
                                  key={`${cfg.series.department}-${point.month}`}
                                  className="text-right tabular-nums"
                                >
                                  <div className="flex flex-col items-end">
                                    <span className="font-medium">
                                      {formatVnCurrency(point.usageValueVnd)}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {formatVnNumber(point.catalogCount)} danh
                                      mục
                                    </span>
                                  </div>
                                </TableCell>
                              ))}
                              <TableCell className="text-right tabular-nums">
                                <div className="flex flex-col items-end">
                                  <span className="font-semibold">
                                    {formatVnCurrency(
                                      cfg.series.totalUsageValueVnd,
                                    )}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatVnNumber(
                                      cfg.series.totalCatalogCount,
                                    )}{' '}
                                    danh mục
                                  </span>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
        {/* Legacy BAO_CAO_TOAN_VIEN charts (commented out per dashboard redesign):
        {reportOk ? (
          <>
            // 1. Top 10 Mặt hàng tiêu thụ cao nhất toàn viện vs Tồn cuối
            <Card
              data-feedback-region="Biểu đồ Top 10 tiêu thụ toàn viện"
              className="shadow-xs"
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Top 10 vật tư / hóa chất sử dụng cao nhất toàn viện vs Tồn cuối
                    </CardTitle>
                    <CardDescription>
                      So sánh giá trị sử dụng trong kỳ và giá trị tồn cuối (VNĐ) —
                      cảnh báo mã đã cạn tồn (= 0 đ)
                    </CardDescription>
                  </div>
                  {reportOk.totals.balanceAnomalyCount > 0 ? (
                    <Badge variant="outline" className="gap-1 text-status-warning">
                      <AlertTriangleIcon className="size-3.5" />
                      {formatVnNumber(reportOk.totals.balanceAnomalyCount)} mã lệch
                      cân đối Đầu + Nhập − Xuất ≠ Cuối
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <ChartContainer
                    config={TOP_USAGE_CHART_CONFIG}
                    className="h-[340px] w-full"
                  >
                    <BarChart
                      data={topUsageChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => formatCompactVndTick(Number(val))}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={168}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            labelKey="fullLabel"
                            formatter={(val) => formatVnCurrency(Number(val))}
                          />
                        }
                      />
                      <Bar
                        dataKey="usageValueVnd"
                        fill="var(--chart-1)"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={14}
                      />
                      <Bar
                        dataKey="closingValueVnd"
                        fill="var(--chart-4)"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={14}
                      />
                    </BarChart>
                  </ChartContainer>
                </div>

                <div className="flex flex-col gap-2 xl:col-span-2">
                  {reportOk.topUsageItems.map((item, index) => (
                    <div
                      key={item.idVt}
                      className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {index + 1}. {item.idVt} — {item.name}
                        </div>
                        <div className="text-muted-foreground tabular-nums">
                          Dùng: {formatVnCurrency(item.usageValueVnd)} (
                          {formatShare(item.usageSharePercent)})
                        </div>
                      </div>
                      {item.closingValueVnd === 0 ? (
                        <Badge variant="destructive" className="shrink-0">
                          Tồn: 0 đ
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0 tabular-nums">
                          Tồn: {formatVnCurrency(item.closingValueVnd)}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            // 2. Top 5 Tiêu thụ Kho Lẻ & Top 5 Tồn kho lớn nhất toàn viện
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="shadow-xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Top 5 tiêu thụ Kho Lẻ lớn nhất
                  </CardTitle>
                  <CardDescription>
                    Tổng xuất Khoa Phòng từ Kho Lẻ:{' '}
                    {formatVnCurrency(reportOk.totals.outboundRetailVnd)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <ChartContainer
                    config={RETAIL_TOP_CONFIG}
                    className="h-[220px] w-full"
                  >
                    <BarChart
                      data={topRetailChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => formatCompactVndTick(Number(val))}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={156}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            labelKey="fullLabel"
                            formatter={(val) => formatVnCurrency(Number(val))}
                          />
                        }
                      />
                      <Bar
                        dataKey="retailUsageValueVnd"
                        fill="var(--chart-2)"
                        radius={[0, 6, 6, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ChartContainer>
                  <div className="grid gap-1.5 text-xs">
                    {reportOk.topRetailUsageItems.map((item, idx) => (
                      <div
                        key={item.idVt}
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                      >
                        <span className="truncate font-medium">
                          {idx + 1}. {item.idVt} — {item.name}
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          {formatVnCurrency(item.retailUsageValueVnd)} (
                          {formatShare(item.usageSharePercent)})
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Top 5 tồn kho cuối kỳ lớn nhất toàn viện
                  </CardTitle>
                  <CardDescription>
                    Tổng tồn toàn viện:{' '}
                    {formatVnCurrency(reportOk.totals.closeTotalVnd)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <ChartContainer
                    config={CLOSING_TOP_CONFIG}
                    className="h-[220px] w-full"
                  >
                    <BarChart
                      data={topClosingChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => formatCompactVndTick(Number(val))}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={156}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            labelKey="fullLabel"
                            formatter={(val) => formatVnCurrency(Number(val))}
                          />
                        }
                      />
                      <Bar
                        dataKey="closingValueVnd"
                        fill="var(--chart-3)"
                        radius={[0, 6, 6, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ChartContainer>
                  <div className="grid gap-1.5 text-xs">
                    {reportOk.topClosingStockItems.map((item, idx) => (
                      <div
                        key={item.idVt}
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                      >
                        <span className="truncate font-medium">
                          {idx + 1}. {item.idVt} — {item.name}
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          {formatVnCurrency(item.closingValueVnd)} (
                          {formatShare(item.closingSharePercent)}) · Dùng:{' '}
                          {formatVnCurrency(item.usageValueVnd)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            // 3. Cơ cấu Trạng thái vận động 341 mã danh mục
            <Card className="shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Cơ cấu trạng thái vận động danh mục (
                  {formatVnNumber(reportOk.totals.totalItems)} mã)
                </CardTitle>
                <CardDescription>
                  Phân nhóm mã đang luân chuyển, đang dùng nhưng cạn tồn (= 0),
                  và tồn đóng băng không xuất trong kỳ
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 lg:grid-cols-2">
                <ChartContainer
                  config={MOVEMENT_CHART_CONFIG}
                  className="h-[220px] w-full"
                >
                  <BarChart
                    data={reportOk.movementBuckets}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis type="number" tickLine={false} axisLine={false} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={190}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) =>
                            `${formatVnNumber(Number(val))} mã`
                          }
                        />
                      }
                    />
                    <Bar dataKey="itemCount" radius={[0, 6, 6, 0]} maxBarSize={24}>
                      {reportOk.movementBuckets.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={BUCKET_COLORS[entry.key] ?? 'var(--chart-1)'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>

                <div className="grid gap-2 text-xs">
                  {reportOk.movementBuckets.map((bucket) => (
                    <div
                      key={bucket.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <div>
                        <div className="font-medium">{bucket.label}</div>
                        <div className="text-muted-foreground tabular-nums">
                          {formatVnNumber(bucket.itemCount)} mã (
                          {formatShare(bucket.itemSharePercent)})
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div>
                          Sử dụng: {formatVnCurrency(bucket.usageValueVnd)} (
                          {formatShare(bucket.usageSharePercent)})
                        </div>
                        <div className="text-muted-foreground">
                          Tồn cuối: {formatVnCurrency(bucket.closingValueVnd)} (
                          {formatShare(bucket.closingSharePercent)})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        ) : hospitalReport && hospitalReport.status !== 'OK' ? (
          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">
                Chưa tải được BAO_CAO_TOAN_VIEN
              </CardTitle>
              <CardDescription>{hospitalReport.message}</CardDescription>
            </CardHeader>
          </Card>
        ) : null}
        */}

        {/* Legacy Dept Cost Horizontal Bar Chart (commented out per dashboard redesign):
        {crossDepartmentUsage ? (
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                So sánh chi phí sử dụng theo Khoa/Phòng (Kho Chính + Kho Lẻ)
              </CardTitle>
              <CardDescription>
                Top 8 Khoa/Phòng nhận vật tư, hóa chất trực tiếp (đã loại trừ
                luân chuyển nội bộ sang Kho Lẻ) · Tổng:{' '}
                {formatVnCurrency(crossDepartmentUsage.totalUsageVnd)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {topDepartments.length === 0 ? (
                <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                  Chưa có dữ liệu xuất sử dụng theo Khoa/Phòng trong kỳ đang
                  chọn.
                </div>
              ) : (
                <ChartContainer
                  config={DEPT_CHART_CONFIG}
                  className="h-[240px] w-full"
                >
                  <BarChart
                    data={topDepartments}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => formatCompactVndTick(Number(val))}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortDept"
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
                    <Bar
                      dataKey="mainUsageValueVnd"
                      stackId="dept"
                      fill="var(--chart-1)"
                      maxBarSize={20}
                    />
                    <Bar
                      dataKey="retailUsageValueVnd"
                      stackId="dept"
                      fill="var(--chart-2)"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={20}
                    />
                  </BarChart>
                </ChartContainer>
              )}
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span>
                  Kho Chính ({crossDepartmentUsage.mainSourceStatus}):{' '}
                  {formatVnCurrency(crossDepartmentUsage.totalMainUsageVnd)}
                </span>
                <span>·</span>
                <span>
                  Kho Lẻ ({crossDepartmentUsage.retailSourceStatus}):{' '}
                  {formatVnCurrency(crossDepartmentUsage.totalRetailUsageVnd)}
                </span>
              </div>
            </CardContent>
          </Card>
        ) : null}
        */}

        {crossDepartmentUsage ? (
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Xu hướng giá trị sử dụng toàn viện theo ngày
                  </CardTitle>
                  <CardDescription>
                    Biến động xuất sử dụng từ XuatKho (Kho Chính) + nhap_su_dung
                    kho le (Kho Lẻ)
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Thông tin nguồn dữ liệu biểu đồ xu hướng theo ngày"
                      />
                    }
                  >
                    <InfoIcon />
                  </TooltipTrigger>
                  <TooltipContent
                    side="left"
                    className="max-w-sm text-left leading-relaxed"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">
                        Nguồn dữ liệu biểu đồ xu hướng theo ngày
                      </span>
                      <span>
                        • Sheet <strong>XuatKho</strong> (Kho Chính, trừ{' '}
                        <strong>Kho lẻ tây y</strong> /{' '}
                        <strong>Kho lẻ nội trú</strong>) + Sheet{' '}
                        <strong>nhap_su_dung kho le</strong> (Kho Lẻ).
                      </span>
                      <span>
                        • Cột đọc: <strong>Ngày sử dụng</strong>,{' '}
                        <strong>Khoa phòng</strong>,{' '}
                        <strong>Giá trị sử dụng</strong>.
                      </span>
                      <span>
                        • Công thức: Nhóm theo ngày sử dụng, cộng tổng Giá trị
                        sử dụng toàn viện mỗi ngày.
                      </span>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent>
              {dailyTrendData.length === 0 ? (
                <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
                  Chưa có phát sinh theo ngày trong khoảng thời gian đang chọn.
                </div>
              ) : (
                <ChartContainer
                  config={TREND_CHART_CONFIG}
                  className="h-[240px] w-full"
                >
                  <AreaChart
                    data={dailyTrendData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="shortDate"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => formatCompactVndTick(Number(val))}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          labelKey="date"
                          formatter={(val) => formatVnCurrency(Number(val))}
                        />
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="totalUsageValueVnd"
                      stroke="var(--chart-1)"
                      fill="var(--chart-1)"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        ) : null}

        {/* Legacy Bottom 1 & 2 Charts (commented out per dashboard redesign):
        {reportOk ? (
          <div className="grid gap-4 lg:grid-cols-2">
            // Bottom 1 (Chart 1 cũ): So sánh Kho Chính vs Kho Lẻ
            <Card className="shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  So sánh Kho Chính vs Kho Lẻ (Tồn đầu · Nhập · Xuất sử dụng · Tồn
                  cuối)
                </CardTitle>
                <CardDescription>
                  Luân chuyển nội bộ KC → KL:{' '}
                  {formatVnCurrency(reportOk.totals.internalTransferVnd)} (tách
                  riêng, không cộng trùng vào tiêu thụ toàn viện)
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ChartContainer
                  config={WAREHOUSE_STAGE_CONFIG}
                  className="h-[240px] w-full"
                >
                  <BarChart
                    data={warehouseComparisonData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="stage"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => formatCompactVndTick(Number(val))}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) => formatVnCurrency(Number(val))}
                        />
                      }
                    />
                    <Bar
                      dataKey="mainValueVnd"
                      fill="var(--chart-1)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                    <Bar
                      dataKey="retailValueVnd"
                      fill="var(--chart-2)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ChartContainer>

                <div className="grid gap-1.5 text-xs">
                  {warehouseComparisonData.map((row) => (
                    <div
                      key={row.stage}
                      className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="font-medium">{row.stage}</span>
                      <span className="font-mono text-muted-foreground">
                        KC: {formatVnCurrency(row.mainValueVnd)} · KL:{' '}
                        {formatVnCurrency(row.retailValueVnd)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            // Bottom 2 (Chart 2 cũ): So sánh Nhập · Sử dụng · Tồn cuối theo 3 Nhóm hàng
            <Card className="shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng
                </CardTitle>
                <CardDescription>
                  Đối chiếu Hóa chất, Vật tư và Vật tư y dụng cụ khác (VNĐ & tỷ
                  trọng %)
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ChartContainer
                  config={CATEGORY_STAGE_CONFIG}
                  className="h-[240px] w-full"
                >
                  <BarChart
                    data={reportOk.categories}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="category"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => formatCompactVndTick(Number(val))}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) => formatVnCurrency(Number(val))}
                        />
                      }
                    />
                    <Bar
                      dataKey="inboundValueVnd"
                      fill="var(--chart-3)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="totalUsageValueVnd"
                      fill="var(--chart-1)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="closingValueVnd"
                      fill="var(--chart-4)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ChartContainer>

                <div className="grid gap-1.5 text-xs">
                  {reportOk.categories.map((cat) => (
                    <div
                      key={cat.category}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="font-medium">
                        {cat.category} ({formatVnNumber(cat.itemCount)} mã)
                      </span>
                      <span className="font-mono text-muted-foreground">
                        Dùng: {formatVnCurrency(cat.totalUsageValueVnd)} (
                        {formatShare(cat.usageSharePercent)}) · Tồn:{' '}
                        {formatVnCurrency(cat.closingValueVnd)} (
                        {formatShare(cat.closingSharePercent)})
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
        */}
      </div>
    </TooltipProvider>
  );
}
