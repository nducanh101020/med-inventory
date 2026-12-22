'use client';

import Link from 'next/link';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  LockIcon,
  PinIcon,
  RefreshCwIcon,
  SearchIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SELECT_CONTROL_CLASS } from '@/components/shared/inventory-data-table';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuthMe } from '@/hooks/use-auth-me';
import { normalizeSearchText } from '@/lib/formatters/vn-format';
import type {
  ScreenPermission,
  TenderSourceFormatPreset,
} from '@/services/types';

type AccessStatusFilter = 'ALL' | 'granted' | 'locked' | 'not_configured';
type AccessStatusKey = 'granted' | 'locked' | 'not_configured' | 'checking';

interface TenderListEntry {
  key: string;
  name: string;
  isBuiltIn: boolean;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetId: string;
  pinnedToSidebar: boolean;
  detailHref: string;
  permission?: ScreenPermission;
  statusKey: AccessStatusKey;
}

function resolveAccessStatusKey(
  permission: ScreenPermission | undefined,
): AccessStatusKey {
  if (!permission) {
    return 'checking';
  }
  if (permission.status === 'granted') {
    return 'granted';
  }
  if (permission.reason === 'NOT_CONFIGURED') {
    return 'not_configured';
  }
  return 'locked';
}

function renderAccessStatusBadge(statusKey: AccessStatusKey) {
  if (statusKey === 'checking') {
    return <Badge variant="outline">Đang kiểm tra</Badge>;
  }
  if (statusKey === 'granted') {
    return (
      <Badge variant="secondary" className="gap-1">
        <CheckCircle2Icon className="size-3.5 text-status-ok" />
        Có quyền
      </Badge>
    );
  }
  if (statusKey === 'not_configured') {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Chưa cấu hình
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <LockIcon className="size-3.5" aria-label="Bị khóa" />
      Bị khóa
    </Badge>
  );
}

function buildGoogleSheetUrl(spreadsheetId: string): string {
  return spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    : '';
}

export default function TendersListPage() {
  const { authMe, isLoading, isValidating, error, refreshPermissions } =
    useAuthMe();
  const [searchValue, setSearchValue] = useState('');
  const [formatFilter, setFormatFilter] = useState<
    'ALL' | TenderSourceFormatPreset
  >('ALL');
  const [statusFilter, setStatusFilter] = useState<AccessStatusFilter>('ALL');

  const entries = useMemo<TenderListEntry[]>(() => {
    const builtInVtthPerm = authMe?.permissions.tenders;
    const builtInHcxnPerm = authMe?.permissions.chemicalTenders;

    const baseEntries: TenderListEntry[] = [
      {
        key: 'built-in-vtth',
        name: 'Vật tư tiêu hao (VTTH)',
        isBuiltIn: true,
        formatPreset: 'vtth',
        spreadsheetId: builtInVtthPerm?.spreadsheetId ?? '',
        pinnedToSidebar: true,
        detailHref: '/tenders',
        permission: builtInVtthPerm,
        statusKey: resolveAccessStatusKey(builtInVtthPerm),
      },
      {
        key: 'built-in-hcxn',
        name: 'Hóa chất xét nghiệm (HCXN)',
        isBuiltIn: true,
        formatPreset: 'hcxn',
        spreadsheetId: builtInHcxnPerm?.spreadsheetId ?? '',
        pinnedToSidebar: true,
        detailHref: '/tenders/chemicals',
        permission: builtInHcxnPerm,
        statusKey: resolveAccessStatusKey(builtInHcxnPerm),
      },
    ];

    const customEntries: TenderListEntry[] = (authMe?.tenderSources ?? []).map(
      (source) => ({
        key: `custom-${source.id}`,
        name: source.name,
        isBuiltIn: false,
        formatPreset: source.formatPreset,
        spreadsheetId: source.spreadsheetId,
        pinnedToSidebar: source.pinnedToSidebar,
        detailHref: `/tenders/custom?source=${encodeURIComponent(source.id)}`,
        permission: source.permission,
        statusKey: resolveAccessStatusKey(source.permission),
      }),
    );

    return [...baseEntries, ...customEntries];
  }, [authMe]);

  const filteredEntries = useMemo(() => {
    const query = normalizeSearchText(searchValue);
    return entries.filter((entry) => {
      if (formatFilter !== 'ALL' && entry.formatPreset !== formatFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && entry.statusKey !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const searchable = normalizeSearchText(
        `${entry.name} ${entry.formatPreset} ${entry.spreadsheetId}`,
      );
      return searchable.includes(query);
    });
  }, [entries, formatFilter, statusFilter, searchValue]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Danh sách Gói thầu &amp; Nguồn dữ liệu
          </h2>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Tổng hợp toàn bộ gói thầu VTTH, HCXN và các nguồn Google Sheets mở
            rộng kèm trạng thái quyền truy cập của tài khoản hiện tại.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isValidating}
          onClick={() => void refreshPermissions()}
        >
          <RefreshCwIcon className={isValidating ? 'animate-spin' : undefined} />
          Kiểm tra lại quyền
        </Button>
      </div>

      {error && !authMe ? (
        <Card className="mx-auto w-full max-w-xl">
          <CardHeader>
            <CardTitle>Không thể tải danh sách gói thầu</CardTitle>
            <CardDescription>
              {error instanceof Error ? error.message : 'Lỗi kết nối API.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" onClick={() => void refreshPermissions()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card className="shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                Nguồn dữ liệu gói thầu ({filteredEntries.length}/
                {entries.length})
              </CardTitle>
              <CardDescription>
                Bấm &quot;Mở chi tiết&quot; để theo dõi hợp đồng, danh mục vật
                tư và xuất Excel đề xuất gọi hàng.
              </CardDescription>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-64 flex-1 sm:max-w-xs">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Tìm theo tên nguồn hoặc ID Sheet..."
                aria-label="Tìm theo tên nguồn hoặc ID Sheet"
                className="pl-8 text-xs"
              />
            </div>

            <select
              aria-label="Lọc theo mẫu định dạng"
              value={formatFilter}
              onChange={(event) =>
                setFormatFilter(
                  event.target.value as 'ALL' | TenderSourceFormatPreset,
                )
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả mẫu định dạng</option>
              <option value="vtth">Mẫu VTTH</option>
              <option value="hcxn">Mẫu HCXN</option>
            </select>

            <select
              aria-label="Lọc theo trạng thái quyền"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as AccessStatusFilter)
              }
              className={SELECT_CONTROL_CLASS}
            >
              <option value="ALL">Tất cả trạng thái quyền</option>
              <option value="granted">Có quyền</option>
              <option value="locked">Bị khóa</option>
              <option value="not_configured">Chưa cấu hình</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading && !authMe ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên nguồn</TableHead>
                    <TableHead>Mẫu định dạng</TableHead>
                    <TableHead>Trạng thái quyền</TableHead>
                    <TableHead>Google Sheet gốc</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEntries.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        Không tìm thấy nguồn gói thầu phù hợp với bộ lọc hiện
                        tại.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEntries.map((entry) => {
                      const sheetUrl = buildGoogleSheetUrl(entry.spreadsheetId);
                      return (
                        <TableRow key={entry.key}>
                          <TableCell className="font-medium">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{entry.name}</span>
                              {entry.isBuiltIn ? (
                                <Badge variant="secondary">Mặc định</Badge>
                              ) : null}
                              {!entry.isBuiltIn && entry.pinnedToSidebar ? (
                                <Badge variant="outline" className="gap-1">
                                  <PinIcon className="size-3" />
                                  Ghim Sidebar
                                </Badge>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {entry.formatPreset === 'hcxn' ? 'HCXN' : 'VTTH'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {renderAccessStatusBadge(entry.statusKey)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {sheetUrl ? (
                              <a
                                href={sheetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-primary underline-offset-4 hover:underline"
                              >
                                <span>Google Sheet</span>
                                <ExternalLinkIcon className="size-3" />
                              </a>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link
                              href={entry.detailHref}
                              className={buttonVariants({
                                variant:
                                  entry.statusKey === 'granted'
                                    ? 'default'
                                    : 'outline',
                                size: 'sm',
                              })}
                            >
                              <span>Mở chi tiết</span>
                              <ArrowRightIcon className="size-3.5" />
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
