'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LockIcon } from 'lucide-react';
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

export function NavMain({ items }: { items: NavMainItem[] }) {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const hasChildren = Boolean(item.children?.length);
            const isParentActive = hasChildren
              ? item.children?.some((sub) => pathname === sub.url)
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
                          isActive={pathname === sub.url}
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
