'use client';

import Link from 'next/link';
import { RefreshCwIcon, SettingsIcon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export interface NotConfiguredCardProps {
  screenTitle: string;
  message?: string;
  isRetrying?: boolean;
  onRetry: () => void;
}

export function NotConfiguredCard({
  screenTitle,
  message,
  isRetrying = false,
  onRetry,
}: NotConfiguredCardProps) {
  return (
    <Card className="mx-auto w-full max-w-xl border-border/80">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <SettingsIcon className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wider">
            NOT_CONFIGURED
          </span>
        </div>
        <CardTitle className="text-lg">
          Chưa cấu hình nguồn dữ liệu {screenTitle}
        </CardTitle>
        <CardDescription className="max-w-[65ch]">
          Phân hệ này hiện chưa được gắn Link hoặc ID Google Spreadsheet trong
          cấu hình hệ thống.
        </CardDescription>
      </CardHeader>

      {message ? (
        <CardContent className="text-sm">
          <p className="max-w-[65ch] text-xs text-muted-foreground">{message}</p>
        </CardContent>
      ) : null}

      <CardFooter className="flex flex-wrap gap-2">
        <Button type="button" disabled={isRetrying} onClick={onRetry}>
          <RefreshCwIcon className={isRetrying ? 'animate-spin' : undefined} />
          Kiểm tra lại
        </Button>
        <Link href="/settings" className={buttonVariants({ variant: 'outline' })}>
          Mở Cấu hình Sheet
        </Link>
      </CardFooter>
    </Card>
  );
}
