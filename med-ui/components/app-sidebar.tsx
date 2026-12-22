'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import {
  FileSpreadsheetIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  ListIcon,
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
  tenderList: <ListIcon />,
  tenders: <FileSpreadsheetIcon />,
  chemicalTenders: <FlaskConicalIcon />,
  settings: <SettingsIcon />,
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const { signOut } = useAuth();
  const { authMe } = useAuthMe();

  const permissions = authMe?.permissions;
  const tenderSources = authMe?.tenderSources;

  const navItems = React.useMemo<NavMainItem[]>(
    () =>
      SIDEBAR_SCREENS.map((screen) => {
        const subScreens = APP_SCREENS.filter(
          (candidate) => candidate.parentId === screen.id && !candidate.hidden,
        );

        let children: NavMainItem['children'];
        if (subScreens.length > 0) {
          const orderedSubs =
            screen.id === 'tenders'
              ? [
                  ...subScreens.filter((s) => s.id === 'tenderList'),
                  screen,
                  ...subScreens.filter((s) => s.id !== 'tenderList'),
                ]
              : [screen, ...subScreens];

          const mappedSubs = orderedSubs.map((sub) => ({
            title: sub.navTitle ?? sub.title,
            url: sub.href,
            locked: sub.permissionKey
              ? permissions?.[sub.permissionKey]?.status === 'denied'
              : false,
          }));

          if (screen.id === 'tenders' && tenderSources?.length) {
            const pinnedSubs = tenderSources
              .filter((source) => source.pinnedToSidebar)
              .map((source) => ({
                title: source.name,
                url: `/tenders/custom?source=${encodeURIComponent(source.id)}`,
                locked: source.permission.status === 'denied',
              }));
            children = [...mappedSubs, ...pinnedSubs];
          } else {
            children = mappedSubs;
          }
        }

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
    [permissions, tenderSources],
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
              className="h-auto! gap-2.5! data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/dashboard" />}
            >
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-white">
                <img
                  src="/hospital-logo.jpg"
                  alt="Bệnh viện Đa khoa Y học Cổ truyền Hà Nội"
                  className="size-full scale-[1.04] object-cover"
                />
              </div>
              <span className="min-w-0 flex-1 text-left text-xs font-semibold leading-snug text-foreground">
                Bệnh viện Đa khoa Y học Cổ truyền Hà Nội
              </span>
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
