'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, useTransition } from 'react';
import { ShieldCheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/lib/auth/auth-context';
import { sanitizeReturnPath } from '@/lib/auth/return-path';

const noopSubscribe = () => () => {};

function getLoginQueryParams(): { nextPath: string; reason: string | null } {
  if (typeof window === 'undefined') {
    return { nextPath: '/dashboard', reason: null };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    nextPath: sanitizeReturnPath(params.get('next')),
    reason: params.get('reason'),
  };
}

function getReasonFromClient(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return new URLSearchParams(window.location.search).get('reason');
}

export default function LoginPage() {
  const router = useRouter();
  const { status, signIn } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const redirectReason = useSyncExternalStore(
    noopSubscribe,
    getReasonFromClient,
    () => null,
  );

  useEffect(() => {
    if (status === 'authenticated') {
      const { nextPath } = getLoginQueryParams();
      router.replace(nextPath);
    }
  }, [status, router]);

  const handleGoogleSignIn = () => {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        await signIn();
        const { nextPath } = getLoginQueryParams();
        router.replace(nextPath);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Đăng nhập Google thất bại, vui lòng thử lại.',
        );
      }
    });
  };

  const activeAlert =
    errorMessage ??
    (redirectReason === 'expired'
      ? 'Phiên Google đã hết hạn (60 phút). Vui lòng đăng nhập lại.'
      : null);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-border/70 shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheckIcon className="size-5" />
            <span className="text-xs font-medium uppercase tracking-wider">
              Med Inventory
            </span>
          </div>
          <CardTitle className="text-xl">Đăng nhập hệ thống kho y tế</CardTitle>
          <CardDescription>
            Sử dụng tài khoản Google được cấp quyền xem các Google Spreadsheets của
            bệnh viện (<strong>Kho Lẻ</strong>, <strong>Kho Chính</strong>,{' '}
            <strong>Gói thầu</strong>).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {activeAlert ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {activeAlert}
            </div>
          ) : null}

          <Button
            type="button"
            className="w-full"
            size="lg"
            disabled={isPending || status === 'checking'}
            onClick={handleGoogleSignIn}
          >
            {isPending ? 'Đang xác thực Google...' : 'Đăng nhập bằng Google'}
          </Button>
        </CardContent>

        <CardFooter className="text-xs text-muted-foreground">
          Ứng dụng chỉ yêu cầu quyền đọc Google Sheets (
          <code className="mx-0.5 font-mono">spreadsheets.readonly</code>), phiên lưu
          tạm trong tab trình duyệt hiện tại.
        </CardFooter>
      </Card>
    </main>
  );
}
