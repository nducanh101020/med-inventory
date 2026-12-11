'use client';

import {
  FileSpreadsheetIcon,
  FlaskConicalIcon,
  LockKeyholeIcon,
  PackageIcon,
  WarehouseIcon,
} from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, useTransition } from 'react';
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

const MODULES_OVERVIEW = [
  {
    icon: PackageIcon,
    name: 'Kho Lẻ',
    detail: 'Xuất – nhập – tồn 12 khoa phòng & lịch sử Khoa Ngũ Quan',
  },
  {
    icon: WarehouseIcon,
    name: 'Kho Chính',
    detail: 'Thẻ kho điện tử, theo dõi lô date nhập và cảnh báo cận hạn',
  },
  {
    icon: FileSpreadsheetIcon,
    name: 'Thầu VTTH',
    detail: 'Tiến độ thực hiện theo Phần, đề xuất gọi hàng và xuất Excel',
  },
  {
    icon: FlaskConicalIcon,
    name: 'Hóa chất XN',
    detail: 'Theo dõi hợp đồng máy xét nghiệm, Tên thương mại & Lot/Date',
  },
] as const;

function GoogleColorIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4.5 shrink-0"
    >
      <path
        fill="#EA4335"
        d="M12 5.04c1.94 0 3.51.68 4.6 1.72l3.43-3.43C17.95 1.39 15.23 0 12 0 7.31 0 3.26 2.69 1.28 6.62l3.99 3.1C6.22 6.86 8.88 5.04 12 5.04z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.44a5.51 5.51 0 0 1-2.39 3.62l3.87 3c2.26-2.08 3.57-5.15 3.57-8.86z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28l-3.99-3.1A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l3.99-3.1z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.12 0-5.78-1.82-6.73-4.68l-3.99 3.1C3.26 21.31 7.31 24 12 24z"
      />
    </svg>
  );
}

function readLoginQueryParams(): { nextPath: string; reason: string | null } {
  if (typeof window === 'undefined') {
    return { nextPath: '/dashboard', reason: null };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    nextPath: sanitizeReturnPath(params.get('next')),
    reason: params.get('reason'),
  };
}

function getReasonSnapshot(): string | null {
  return readLoginQueryParams().reason;
}

export default function LoginPage() {
  const router = useRouter();
  const { status, signIn } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const redirectReason = useSyncExternalStore(
    noopSubscribe,
    getReasonSnapshot,
    () => null,
  );

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(readLoginQueryParams().nextPath);
    }
  }, [status, router]);

  const handleGoogleSignIn = () => {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        await signIn();
        router.replace(readLoginQueryParams().nextPath);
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
    <MotionConfig reducedMotion="user">
      <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <section className="flex flex-col gap-6 lg:col-span-7">
            <div className="inline-flex w-fit items-center rounded-xl border border-border bg-white px-3.5 py-2 shadow-xs">
              <img
                src="/med-logo.png"
                alt="Bệnh viện Đa khoa Y học Cổ truyền Hà Nội"
                className="h-10 w-auto max-w-full object-contain sm:h-11"
              />
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Quản lý kho vật tư, hóa chất &amp; gói thầu y tế.
              </h1>
              <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground">
                Đồng bộ dữ liệu trực tiếp từ hệ thống Google Spreadsheets của
                bệnh viện với quyền truy cập phân tách theo từng tài khoản.
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {MODULES_OVERVIEW.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.name}
                    className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5"
                  >
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">
                        {mod.name}
                      </span>
                      <span className="text-xs leading-snug text-muted-foreground">
                        {mod.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5">
            <Card className="w-full rounded-2xl border-border bg-card shadow-sm">
              <CardHeader className="flex flex-col gap-2 pb-2">
                <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Med Inventory
                </span>
                <CardTitle className="text-xl">
                  Đăng nhập tài khoản bệnh viện
                </CardTitle>
                <CardDescription>
                  Sử dụng tài khoản Google đã được chia sẻ quyền xem bảng dữ
                  liệu (Kho Lẻ, Kho Chính, Thầu VTTH &amp; Hóa chất XN).
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-4 pt-2">
                {activeAlert ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  >
                    {activeAlert}
                  </div>
                ) : null}

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-center gap-2.5 border-input bg-background text-sm font-medium text-foreground shadow-xs transition-all hover:bg-accent active:scale-[0.985]"
                  disabled={isPending || status === 'checking'}
                  onClick={handleGoogleSignIn}
                >
                  <GoogleColorIcon />
                  <span>
                    {isPending
                      ? 'Đang xác thực Google...'
                      : 'Đăng nhập bằng Google'}
                  </span>
                </Button>
              </CardContent>

              <CardFooter className="flex items-start gap-2 border-t border-border/70 bg-muted/30 py-3.5 text-xs text-muted-foreground">
                <LockKeyholeIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>
                  Chỉ yêu cầu quyền đọc Google Sheets (
                  <code className="font-mono text-foreground">
                    spreadsheets.readonly
                  </code>
                  ). Phiên chỉ lưu tạm trên tab trình duyệt hiện tại.
                </span>
              </CardFooter>
            </Card>
          </section>
        </motion.div>
      </main>
    </MotionConfig>
  );
}
