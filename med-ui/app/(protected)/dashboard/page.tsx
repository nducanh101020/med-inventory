'use client';

import Link from 'next/link';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  LockIcon,
  RefreshCwIcon,
} from 'lucide-react';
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
import { useAuthMe } from '@/hooks/use-auth-me';
import type { ScreenPermission } from '@/services/types';

interface ModuleCardConfig {
  key: 'retailWarehouse' | 'mainWarehouse' | 'tenders';
  title: string;
  subtitle: string;
  href: string;
}

const MODULE_CARDS: readonly ModuleCardConfig[] = [
  {
    key: 'retailWarehouse',
    title: 'Kho Lẻ (Xuất – Nhập – Tồn)',
    subtitle: 'Theo dõi XNT_KHOLE, 12 khoa/phòng & lịch sử Khoa Ngũ Quan',
    href: '/retail-warehouse',
  },
  {
    key: 'mainWarehouse',
    title: 'Kho Chính (Thẻ Kho Điện Tử)',
    subtitle: 'Quản lý TongHop, Cảnh báo date NhapKho & xuất XuatKho',
    href: '/main-warehouse',
  },
  {
    key: 'tenders',
    title: 'Quản Lý Thầu & Tiếp Liệu',
    subtitle: 'Theo dõi Gói thầu theo Phần, tiến độ thực hiện Mã & xuất Excel',
    href: '/tenders',
  },
];

function renderPermissionBadge(permission: ScreenPermission | undefined) {
  if (!permission) {
    return <Badge variant="outline">Đang kiểm tra</Badge>;
  }
  if (permission.status === 'granted') {
    return (
      <Badge variant="secondary" className="gap-1">
        <CheckCircle2Icon className="size-3.5 text-primary" />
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Xin chào, {authMe?.user.name || authMe?.user.email || 'Nhân viên kho'}
          </h2>
          <p className="text-sm text-muted-foreground">
            Trạng thái quyền xem Google Spreadsheets theo tài khoản Google hiện tại.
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

      <div className="grid gap-4 md:grid-cols-3">
        {MODULE_CARDS.map((card) => {
          const permission = authMe?.permissions[card.key];
          return (
            <Card key={card.key} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{card.title}</CardTitle>
                  {renderPermissionBadge(permission)}
                </div>
                <CardDescription>{card.subtitle}</CardDescription>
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

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">Khung KPI Tổng Quan (Màn hình 1)</CardTitle>
          <CardDescription>
            Khu vực tổng hợp KPI tồn kho, biến động giá trị và cảnh báo liên kho đang
            chờ cập nhật đặc tả nghiệp vụ chi tiết trước khi kết nối API riêng.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
