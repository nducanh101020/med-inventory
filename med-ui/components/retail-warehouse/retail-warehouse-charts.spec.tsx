import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  buildDepartmentUsageSummary,
  DepartmentUsageTooltip,
  RetailWarehouseCharts,
} from '@/components/retail-warehouse/retail-warehouse-charts';
import type { RetailStockItem } from '@/services/types';

function makeRetailItem(
  overrides: Partial<RetailStockItem>,
): RetailStockItem {
  return {
    rowKey: 'VT-1#1',
    idVt: 'VT-1',
    name: 'Vật tư mẫu',
    category: 'Vật tư',
    unit: 'Cái',
    unitPriceVnd: 1000,
    openingQty: 0,
    inboundQty: 0,
    departments: {},
    totalReturnedQty: 0,
    retailUsedQty: 0,
    sheetUsageValueVnd: 0,
    totalAmountVnd: 0,
    closingQty: 0,
    closingValueVnd: 0,
    baselineQty: 0,
    stt: 1,
    ...overrides,
  };
}

describe('RetailWarehouseCharts department aggregation & tooltip', () => {
  it('counts distinct ID VT categories, computes qty * unitPriceVnd, sorts by amount desc, and slices Top 6', () => {
    const items: RetailStockItem[] = [
      // Duplicate ID VT across two rows: counts as 1 category for Khoa A, sums both amounts
      makeRetailItem({
        rowKey: 'DMC-01#1',
        idVt: 'DMC-01',
        unitPriceVnd: 2000,
        departments: { 'Khoa A': 5, 'Khoa B': 10 },
      }),
      makeRetailItem({
        rowKey: 'DMC-01#2',
        idVt: ' dmc-01 ',
        unitPriceVnd: 3000,
        departments: { 'Khoa A': 2 },
      }),
      makeRetailItem({
        rowKey: 'DMC-02#3',
        idVt: 'DMC-02',
        unitPriceVnd: 5000,
        departments: { 'Khoa B': 3, 'Khoa C': 1, 'Khoa D': 1, 'Khoa E': 1, 'Khoa F': 1, 'Khoa G': 1 },
      }),
      // Zero/null unitPriceVnd item still counts as a used category if qty > 0
      makeRetailItem({
        rowKey: 'DMC-03#4',
        idVt: 'DMC-03',
        unitPriceVnd: null,
        departments: { 'Khoa H': 4, 'Khoa Không Dùng': 0 },
      }),
    ];

    const summary = buildDepartmentUsageSummary(items, [
      'Khoa A',
      'Khoa B',
      'Khoa C',
      'Khoa D',
      'Khoa E',
      'Khoa F',
      'Khoa G',
      'Khoa H',
      'Khoa Không Dùng',
    ]);

    expect(summary).toHaveLength(6);
    expect(summary[0]).toEqual({
      dept: 'Khoa B',
      fullDept: 'Khoa B',
      categoryCount: 2,
      amount: 35000, // 10*2000 + 3*5000
    });
    expect(summary[1]).toEqual({
      dept: 'Khoa A',
      fullDept: 'Khoa A',
      categoryCount: 1, // deduplicated DMC-01
      amount: 16000, // 5*2000 + 2*3000
    });
    expect(summary.some((entry) => entry.fullDept === 'Khoa G')).toBe(false);
    expect(summary.some((entry) => entry.fullDept === 'Khoa H')).toBe(false);
    expect(
      summary.some((entry) => entry.fullDept === 'Khoa Không Dùng'),
    ).toBe(false);
  });

  it('retains a department that used items even when unitPriceVnd is null', () => {
    const items = [
      makeRetailItem({
        rowKey: 'VT-0#1',
        idVt: 'VT-0',
        unitPriceVnd: null,
        departments: { 'Khoa Nhi': 3 },
      }),
    ];

    const summary = buildDepartmentUsageSummary(items, ['Khoa Nhi']);
    expect(summary).toEqual([
      {
        dept: 'Khoa Nhi',
        fullDept: 'Khoa Nhi',
        categoryCount: 1,
        amount: 0,
      },
    ]);
  });

  it('renders DepartmentUsageTooltip with category count and VNĐ usage value without đv', () => {
    render(
      <DepartmentUsageTooltip
        active
        payload={[
          {
            payload: {
              dept: 'Khoa Nội Tổng Hợp',
              fullDept: 'Khoa Nội Tổng Hợp (Tầng 3)',
              categoryCount: 14,
              amount: 12500000,
            },
          },
        ]}
      />,
    );

    expect(
      screen.getByText('Khoa Nội Tổng Hợp (Tầng 3)'),
    ).toBeInTheDocument();
    expect(screen.getByText('14 danh mục')).toBeInTheDocument();
    expect(screen.getByText('12.500.000 đ')).toBeInTheDocument();
    expect(screen.queryByText(/\bđv\b/i)).not.toBeInTheDocument();
  });

  it('updates chart card description to reflect value and category count', () => {
    render(
      <RetailWarehouseCharts
        items={[
          makeRetailItem({
            unitPriceVnd: 1500,
            departments: { 'Khoa Nội': 10 },
            totalAmountVnd: 15000,
          }),
        ]}
        departments={['Khoa Nội']}
      />,
    );

    expect(
      screen.getByText(
        'Top 6 Khoa/Phòng theo giá trị sử dụng và số danh mục (VNĐ)',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\bđv\b/i)).not.toBeInTheDocument();
  });
});
