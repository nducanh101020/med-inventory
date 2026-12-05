'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import {
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ShieldCheckIcon,
  WarehouseIcon,
} from 'lucide-react';
import { NavMain, type NavMainItem } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useAuthMe } from '@/hooks/use-auth-me';
import { useAuth } from '@/lib/auth/auth-context';

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const { signOut } = useAuth();
  const { authMe } = useAuthMe();

  const permissions = authMe?.permissions;

  const navItems = React.useMemo<NavMainItem[]>(
    () => [
      {
        title: 'Tổng quan',
        url: '/dashboard',
        icon: <LayoutDashboardIcon />,
      },
      {
        title: 'Kho Lẻ',
        url: '/retail-warehouse',
        icon: <PackageIcon />,
        locked: permissions?.retailWarehouse.status === 'denied',
      },
      {
        title: 'Kho Chính',
        url: '/main-warehouse',
        icon: <WarehouseIcon />,
        locked: permissions?.mainWarehouse.status === 'denied',
      },
      {
        title: 'Thầu & Tiếp Liệu',
        url: '/tenders',
        icon: <FileSpreadsheetIcon />,
        locked: permissions?.tenders.status === 'denied',
      },
    ],
    [permissions],
  );

  const user = React.useMemo(
    () => ({
      name:
        authMe?.user.name?.trim() ||
        authMe?.user.email?.split('@')[0] ||
        'Đang tải...',
      email: authMe?.user.email ?? '',
    }),
    [authMe],
  );

  const handleSignOut = React.useCallback(async () => {
    await signOut();
    router.replace('/login');
  }, [signOut, router]);

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/dashboard" />}
            >
              <ShieldCheckIcon className="size-5! text-primary" />
              <span className="text-base font-semibold">Med Inventory</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} onSignOut={handleSignOut} />
      </SidebarFooter>
    </Sidebar>
  );
}
