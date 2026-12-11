'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import {
  FileSpreadsheetIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  PackageIcon,
  SettingsIcon,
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
import {
  APP_SCREENS,
  SIDEBAR_SCREENS,
  type AppScreenDefinition,
} from '@/lib/nav/screens';

const SCREEN_ICONS: Record<AppScreenDefinition['id'], React.ReactNode> = {
  dashboard: <LayoutDashboardIcon />,
  retailWarehouse: <PackageIcon />,
  mainWarehouse: <WarehouseIcon />,
  tenders: <FileSpreadsheetIcon />,
  chemicalTenders: <FlaskConicalIcon />,
  settings: <SettingsIcon />,
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const { signOut } = useAuth();
  const { authMe } = useAuthMe();

  const permissions = authMe?.permissions;

  const navItems = React.useMemo<NavMainItem[]>(
    () =>
      SIDEBAR_SCREENS.map((screen) => {
        const subScreens = APP_SCREENS.filter(
          (candidate) => candidate.parentId === screen.id && !candidate.hidden,
        );
        const children =
          subScreens.length > 0
            ? [screen, ...subScreens].map((sub) => ({
                title: sub.navTitle ?? sub.title,
                url: sub.href,
                locked: sub.permissionKey
                  ? permissions?.[sub.permissionKey]?.status === 'denied'
                  : false,
              }))
            : undefined;

        return {
          title: screen.title,
          url: screen.href,
          icon: SCREEN_ICONS[screen.id],
          locked: screen.permissionKey
            ? permissions?.[screen.permissionKey]?.status === 'denied'
            : false,
          children,
        };
      }),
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
              className="h-auto! data-[slot=sidebar-menu-button]:p-1!"
              render={<Link href="/dashboard" />}
            >
              <div className="flex w-full items-center justify-center rounded-lg border border-border/60 bg-white px-2 py-1.5">
                <img
                  src="/med-logo.png"
                  alt="Med Inventory - Bệnh viện Đa khoa Y học Cổ truyền Hà Nội"
                  className="h-8 w-auto max-w-full object-contain"
                />
              </div>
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
