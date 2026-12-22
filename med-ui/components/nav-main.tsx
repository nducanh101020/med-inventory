'use client';

import Link from 'next/link';
import * as NextNavigation from 'next/navigation';
import { LockIcon } from 'lucide-react';
import * as React from 'react';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';

export interface NavSubItem {
  title: string;
  url: string;
  locked?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: React.ReactNode;
  locked?: boolean;
  children?: NavSubItem[];
}

const useOptionalSearchParams: () => URLSearchParams | null =
  typeof NextNavigation.useSearchParams === 'function'
    ? NextNavigation.useSearchParams
    : () => null;

function isNavUrlActive(
  pathname: string | null,
  sourceParam: string | null,
  targetUrl: string,
): boolean {
  if (!pathname) {
    return false;
  }
  const queryIndex = targetUrl.indexOf('?');
  if (queryIndex === -1) {
    return pathname === targetUrl;
  }
  const targetPath = targetUrl.slice(0, queryIndex);
  const targetParams = new URLSearchParams(targetUrl.slice(queryIndex + 1));
  const targetSource = targetParams.get('source');
  return pathname === targetPath && Boolean(targetSource) && sourceParam === targetSource;
}

function NavMainInner({
  items,
  sourceParam,
}: {
  items: NavMainItem[];
  sourceParam: string | null;
}) {
  const pathname = NextNavigation.usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const hasChildren = Boolean(item.children?.length);
            const isParentActive = hasChildren
              ? item.children?.some((sub) =>
                  isNavUrlActive(pathname, sourceParam, sub.url),
                ) ||
                (item.url === '/tenders' && pathname === '/tenders/custom')
              : pathname === item.url;

            return (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={Boolean(isParentActive)}
                  render={<Link href={item.url} />}
                >
                  {item.icon}
                  <span className="flex-1 truncate">{item.title}</span>
                  {!hasChildren && item.locked ? (
                    <LockIcon
                      className="ml-auto size-3.5 text-muted-foreground"
                      aria-label="Chưa có quyền"
                    />
                  ) : null}
                </SidebarMenuButton>

                {hasChildren ? (
                  <SidebarMenuSub>
                    {item.children?.map((sub) => (
                      <SidebarMenuSubItem key={sub.url}>
                        <SidebarMenuSubButton
                          isActive={isNavUrlActive(
                            pathname,
                            sourceParam,
                            sub.url,
                          )}
                          render={<Link href={sub.url} />}
                        >
                          <span className="flex-1 truncate">{sub.title}</span>
                          {sub.locked ? (
                            <LockIcon
                              className="ml-auto size-3 text-muted-foreground"
                              aria-label="Chưa có quyền"
                            />
                          ) : null}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                ) : null}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function NavMainWithSearchParams({ items }: { items: NavMainItem[] }) {
  const searchParams = useOptionalSearchParams();
  const sourceParam = searchParams?.get('source') ?? null;
  return <NavMainInner items={items} sourceParam={sourceParam} />;
}

export function NavMain({ items }: { items: NavMainItem[] }) {
  return (
    <React.Suspense
      fallback={<NavMainInner items={items} sourceParam={null} />}
    >
      <NavMainWithSearchParams items={items} />
    </React.Suspense>
  );
}
