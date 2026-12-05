'use client';

import { LockIcon, RefreshCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export interface PermissionDeniedCardProps {
  screenTitle: string;
  spreadsheetId: string;
  message?: string;
  isRetrying?: boolean;
  onRetry: () => void;
}

export function PermissionDeniedCard({
  screenTitle,
  spreadsheetId,
  message,
  isRetrying = false,
  onRetry,
}: PermissionDeniedCardProps) {
  return (
    <Card className="mx-auto w-full max-w-xl border-border/80">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <LockIcon className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wider">
            PERMISSION_DENIED
          </span>
        </div>
        <CardTitle className="text-lg">
          Chưa có quyền xem {screenTitle}
        </CardTitle>
        <CardDescription className="max-w-[65ch]">
          Tài khoản Google hiện tại chưa được cấp quyền Viewer trên Google
          Spreadsheet nguồn của phân hệ này.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2 text-sm">
        {spreadsheetId ? (
          <div className="rounded-md bg-muted/60 px-3 py-2">
            <span className="text-xs text-muted-foreground">
              Mã Google Spreadsheet cần xin quyền:
            </span>
            <p className="mt-0.5 font-mono text-xs break-all text-foreground">
              {spreadsheetId}
            </p>
          </div>
        ) : null}
        {message ? (
          <p className="max-w-[65ch] text-xs text-muted-foreground">{message}</p>
        ) : null}
      </CardContent>

      <CardFooter>
        <Button type="button" disabled={isRetrying} onClick={onRetry}>
          <RefreshCwIcon className={isRetrying ? 'animate-spin' : undefined} />
          Kiểm tra lại quyền
        </Button>
      </CardFooter>
    </Card>
  );
}
