'use client';

import Link from 'next/link';
import { AlertCircleIcon, CheckCircle2Icon, Loader2Icon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  CONFIRMED_CHEMICAL_TENDERS_EXCEL_COLUMNS,
  CONFIRMED_TENDERS_EXCEL_COLUMNS,
  type ConfirmedTenderExportRow,
  type ProposedTenderExportRow,
} from '@/app/(protected)/tenders/tenders-config';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSheetSettings } from '@/hooks/use-sheet-settings';
import { ApiError } from '@/lib/api/api-error';
import { useAuth } from '@/lib/auth/auth-context';
import { exportRowsToXlsx } from '@/lib/excel/export-xlsx';
import { formatVnCurrency } from '@/lib/formatters/vn-format';
import { tendersService } from '@/services/tenders.service';
import type {
  ConfirmOrderPayload,
  TenderOrderConfirmationCategory,
} from '@/services/types';

const VN_UTC_OFFSET_MS = 7 * 3_600_000;

function generateOrderCode(): string {
  const vnDate = new Date(Date.now() + VN_UTC_OFFSET_MS);
  const yyyy = vnDate.getUTCFullYear();
  const mm = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vnDate.getUTCDate()).padStart(2, '0');
  const hh = String(vnDate.getUTCHours()).padStart(2, '0');
  const min = String(vnDate.getUTCMinutes()).padStart(2, '0');
  const ss = String(vnDate.getUTCSeconds()).padStart(2, '0');
  return `GH-${yyyy}${mm}${dd}-${hh}${min}${ss}`;
}

interface ConfirmErrorState {
  message: string;
  isNotConfigured?: boolean;
}

function isSheetNotConfiguredError(err: unknown): boolean {
  if (!(err instanceof ApiError)) {
    return false;
  }
  const details = err.details as { code?: unknown } | undefined;
  return (
    details?.code === 'CONFIRMATION_SHEET_NOT_CONFIGURED' ||
    err.message.includes('CONFIRMATION_SHEET_NOT_CONFIGURED')
  );
}

interface ConfirmOrderDialogContentProps {
  onOpenChange: (open: boolean) => void;
  category: TenderOrderConfirmationCategory;
  items: ProposedTenderExportRow[];
  showChemicalColumns: boolean;
  filePrefix: string;
}

function ConfirmOrderDialogContent({
  onOpenChange,
  category,
  items,
  showChemicalColumns,
  filePrefix,
}: ConfirmOrderDialogContentProps) {
  const { hasWriteScope, ensureWriteScope } = useAuth();
  const { data: settings } = useSheetSettings();

  const [orderCode] = useState<string>(() => generateOrderCode());
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorState, setErrorState] = useState<ConfirmErrorState | null>(null);

  const totalAmountVnd = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Math.round((item.unitPriceVnd ?? 0) * item.proposedQty),
        0,
      ),
    [items],
  );

  const targetConfig = settings?.sheets.orderConfirmation;
  const hasConfiguredSheet = Boolean(targetConfig?.spreadsheetId);

  const buildPayload = (): ConfirmOrderPayload => ({
    category,
    orderCode,
    note: note.trim() || undefined,
    items: items.map((item) => ({
      partCode: item.partCode ?? '',
      code: item.code,
      description: item.description,
      ...(item.tradeName?.trim() ? { tradeName: item.tradeName.trim() } : {}),
      unit: item.unit ?? '',
      proposedQty: item.proposedQty,
      unitPriceVnd: item.unitPriceVnd ?? 0,
      remainingQty: item.remainingQty,
      supplier: item.supplier ?? '',
    })),
  });

  const handleConfirmSubmit = async () => {
    if (items.length === 0 || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setErrorState(null);

    try {
      const granted = await ensureWriteScope();
      if (!granted) {
        setErrorState({
          message: 'Bạn cần cấp quyền ghi Google Sheets để xác nhận gọi hàng.',
        });
        return;
      }

      const payload = buildPayload();
      let response = await tendersService.confirmOrder(payload);

      if (
        response.status === 'PERMISSION_DENIED' &&
        response.reason === 'INSUFFICIENT_SCOPE'
      ) {
        const retriedGrant = await ensureWriteScope(true);
        if (retriedGrant) {
          response = await tendersService.confirmOrder(payload);
        }
      }

      if (response.status === 'PERMISSION_DENIED') {
        setErrorState({
          message:
            response.message ??
            'Tài khoản chưa có quyền ghi vào Google Sheet xác nhận gọi hàng.',
        });
        return;
      }

      const confirmedRows: ConfirmedTenderExportRow[] = items.map((item) => ({
        ...item,
        orderCode: response.orderCode,
      }));

      await exportRowsToXlsx({
        fileName: `Xac_nhan_goi_thau_${filePrefix}_${response.orderCode}.xlsx`,
        sheetName: 'XacNhanGoiHang',
        columns: showChemicalColumns
          ? CONFIRMED_CHEMICAL_TENDERS_EXCEL_COLUMNS
          : CONFIRMED_TENDERS_EXCEL_COLUMNS,
        rows: confirmedRows,
      });

      toast.success(
        response.alreadyConfirmed
          ? `Phiếu ${response.orderCode} đã được ghi trước đó. Đã tải lại file Excel.`
          : `Đã ghi ${response.appendedRows ?? items.length} dòng lên Sheet xác nhận (${response.orderCode}) và xuất Excel.`,
      );
      onOpenChange(false);
    } catch (err) {
      if (isSheetNotConfiguredError(err)) {
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : 'Chưa cấu hình Google Sheet xác nhận gọi hàng trong Cài đặt.',
          isNotConfigured: true,
        });
        return;
      }
      setErrorState({
        message:
          err instanceof Error
            ? err.message
            : 'Không thể xác nhận gọi hàng. Vui lòng thử lại.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Xác nhận gọi hàng ({category})</DialogTitle>
        <DialogDescription>
          Ghi nhật ký các mặt hàng đã chọn vào Google Sheet xác nhận và tải
          xuống file Excel đính kèm mã phiếu.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-1 text-sm">
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <div>
            <p className="text-xs text-muted-foreground">Mã phiếu</p>
            <p className="font-mono font-semibold text-foreground">
              {orderCode}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Số mặt hàng</p>
            <p className="font-semibold tabular-nums">
              {items.length} mặt hàng
            </p>
          </div>
          <div className="col-span-2 flex items-baseline justify-between border-t border-border/60 pt-2">
            <span className="text-xs text-muted-foreground">
              Tổng tiền dự kiến
            </span>
            <span className="text-base font-semibold text-primary tabular-nums">
              {formatVnCurrency(totalAmountVnd)}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-border/70 px-3 py-2 text-xs text-muted-foreground">
          {targetConfig ? (
            hasConfiguredSheet ? (
              <p>
                Đích ghi:{' '}
                <span className="font-mono text-foreground">
                  {targetConfig.range}
                </span>
              </p>
            ) : (
              <p className="text-amber-700 dark:text-amber-400">
                Chưa gắn link Google Sheet Xác nhận gọi hàng.
              </p>
            )
          ) : (
            <p>Đang kiểm tra cấu hình Google Sheet đích...</p>
          )}
          {!hasWriteScope ? (
            <p className="mt-1">
              Lần đầu xác nhận sẽ mở cửa sổ Google để cấp quyền ghi Google Sheets.
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="confirm-order-note" className="mb-1.5 block text-xs">
            Ghi chú đợt gọi hàng (tùy chọn)
          </Label>
          <Input
            id="confirm-order-note"
            value={note}
            maxLength={500}
            disabled={isSubmitting}
            placeholder="Ví dụ: Giao đợt tháng 12, giao gấp thứ 2..."
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        {errorState ? (
          <div
            role="alert"
            className="flex flex-col gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <div className="flex items-start gap-2">
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
              <span>{errorState.message}</span>
            </div>
            {errorState.isNotConfigured ? (
              <Link
                href="/settings"
                className="ml-6 font-medium underline underline-offset-4"
              >
                Mở Cài đặt Google Sheets
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => onOpenChange(false)}
        >
          Hủy
        </Button>
        <Button
          type="button"
          disabled={isSubmitting || items.length === 0}
          onClick={() => void handleConfirmSubmit()}
        >
          {isSubmitting ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <CheckCircle2Icon />
          )}
          Ghi Sheet &amp; Xuất Excel
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export function ConfirmOrderDialog({
  open,
  onOpenChange,
  ...props
}: ConfirmOrderDialogContentProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ConfirmOrderDialogContent onOpenChange={onOpenChange} {...props} />
      ) : null}
    </Dialog>
  );
}
