'use client';

import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  SearchIcon,
} from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { normalizeSearchText } from '@/lib/formatters/vn-format';
import { cn } from '@/lib/utils';

export const SELECT_CONTROL_CLASS =
  'h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground';

export const inventoryTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
});

export type InventoryTableFeatures = typeof inventoryTableFeatures;
export type InventoryColumnDef<TData extends RowData> = ColumnDef<
  InventoryTableFeatures,
  TData,
  unknown
>;

export interface InventoryDataTableProps<TData extends RowData> {
  data: TData[];
  columns: InventoryColumnDef<TData>[];
  getRowId: (row: TData, index: number) => string;
  searchValue: string;
  onSearchChange: (nextValue: string) => void;
  searchPlaceholder?: string;
  getSearchableText?: (row: TData) => string;
  toolbarSlot?: React.ReactNode;
  renderExportActions?: (filteredRows: TData[]) => React.ReactNode;
  pageSizeOptions?: readonly number[];
  emptyMessage?: string;
}

export function InventoryDataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  getSearchableText,
  toolbarSlot,
  renderExportActions,
  pageSizeOptions = [20, 50, 100],
  emptyMessage = 'Không có dữ liệu phù hợp với bộ lọc.',
}: InventoryDataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: pageSizeOptions[0] ?? 20,
  });

  const deferredSearch = useDeferredValue(searchValue);
  const isSearchPending = searchValue !== deferredSearch;

  const table = useTable({
    features: inventoryTableFeatures,
    data,
    columns,
    getRowId,
    state: {
      globalFilter: deferredSearch,
      sorting,
      pagination,
    },
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = normalizeSearchText(String(filterValue ?? ''));
      if (!query) {
        return true;
      }
      const haystack = getSearchableText
        ? getSearchableText(row.original)
        : Object.values(row.original as Record<string, unknown>)
            .filter((v) => v !== null && v !== undefined)
            .join(' ');
      return normalizeSearchText(haystack).includes(query);
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const filteredRowObjects = table.getFilteredRowModel().flatRows;
  const filteredRows = useMemo(
    () => filteredRowObjects.map((r) => r.original),
    [filteredRowObjects],
  );
  const rows = table.getRowModel().rows;
  const safePageCount = Math.max(
    1,
    Math.ceil(filteredRows.length / pagination.pageSize),
  );
  const currentPageIndex = Math.min(pagination.pageIndex, safePageCount - 1);

  return (
    <div className="flex flex-col gap-3">
      <div
        data-feedback-region="Thanh tìm kiếm & lọc"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="relative min-w-64 flex-1 sm:max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchValue}
            onChange={(event) => {
              onSearchChange(event.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
        {toolbarSlot || renderExportActions ? (
          <div className="flex flex-wrap items-center gap-2">
            {toolbarSlot}
            {renderExportActions ? renderExportActions(filteredRows) : null}
          </div>
        ) : null}
      </div>

      <div
        data-feedback-region="Bảng dữ liệu"
        className={cn(
          'overflow-x-auto rounded-lg border border-border bg-card shadow-xs transition-opacity duration-150',
          isSearchPending ? 'opacity-70' : 'opacity-100',
        )}
      >
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted/90 backdrop-blur-xs">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortDir = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id} className="whitespace-nowrap">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                        >
                          <FlexRender header={header} />
                          {sortDir === 'asc' ? (
                            <ArrowUpIcon className="size-3.5 text-primary" />
                          ) : sortDir === 'desc' ? (
                            <ArrowDownIcon className="size-3.5 text-primary" />
                          ) : (
                            <ArrowUpDownIcon className="size-3.5 text-muted-foreground/60" />
                          )}
                        </button>
                      ) : (
                        <FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3 tabular-nums">
          <span>Hiển thị {filteredRows.length} kết quả</span>
          <label className="inline-flex items-center gap-1.5">
            <span>Số dòng:</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pagination.pageSize}
              onChange={(event) =>
                setPagination({
                  pageIndex: 0,
                  pageSize: Number(event.target.value),
                })
              }
              className={SELECT_CONTROL_CLASS}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2 tabular-nums">
          <span>
            Trang {currentPageIndex + 1} / {safePageCount}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Trang trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Trang sau
          </Button>
        </div>
      </div>
    </div>
  );
}
