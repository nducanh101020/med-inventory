'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthMe } from '@/hooks/use-auth-me';
import { useAuth } from '@/lib/auth/auth-context';
import { onAuthExpired } from '@/lib/auth/token-store';

function buildLoginRedirect(pathname: string | null, reason?: 'expired'): string {
  const params = new URLSearchParams();
  if (reason) {
    params.set('reason', reason);
  }
  if (pathname && pathname.startsWith('/') && !pathname.startsWith('/login')) {
    params.set('next', pathname);
  }
  const qs = params.toString();
  return qs ? `/login?${qs}` : '/login';
}

const loadingSkeletonShell = (
  <div className="flex min-h-screen flex-col gap-6 bg-background p-6">
    <div className="flex items-center justify-between">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-8 w-32" />
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
    <Skeleton className="h-80 w-full" />
  </div>
);

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, signOut } = useAuth();
  const { authMe, error, isLoading, refreshPermissions } = useAuthMe();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(buildLoginRedirect(pathname));
    }
  }, [status, pathname, router]);

  useEffect(() => {
    return onAuthExpired(() => {
      router.replace(buildLoginRedirect(pathname, 'expired'));
    });
  }, [pathname, router]);

  if (status === 'checking' || status === 'unauthenticated') {
    return loadingSkeletonShell;
  }

  if (isLoading && !authMe) {
    return loadingSkeletonShell;
  }

  if (error && !authMe) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Không thể xác minh phiên làm việc</CardTitle>
            <CardDescription>
              {error instanceof Error
                ? error.message
                : 'Kết nối tới med-api thất bại.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button type="button" onClick={() => void refreshPermissions()}>
              Thử lại
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await signOut();
                router.replace('/login');
              }}
            >
              Đăng nhập lại
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <>{children}</>;
}
