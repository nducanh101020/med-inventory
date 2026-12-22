'use client';

import { RotateCcwIcon, SaveIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthMe } from '@/hooks/use-auth-me';
import { useSheetSettings } from '@/hooks/use-sheet-settings';
import { settingsService } from '@/services/settings.service';
import type { SheetSettingsResponse } from '@/services/types';
import {
  buildFormStateFromResponse,
  buildUpdatePayloadFromForm,
  getRangeValidationError,
  type RangeFieldParts,
  type SettingsFormState,
  type SettingsTabKey,
} from './settings-config';

const SETTINGS_LOADING_SKELETON = (
  <div className="flex flex-col gap-6">
    <Skeleton className="h-10 w-72" />
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-80 w-full" />
  </div>
);

function formatUpdatedAt(iso: string | null): string {
  if (!iso) {
    return 'Chưa có cập nhật KV';
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return `Cập nhật: ${parsed.toLocaleString('vi-VN')}`;
}

interface RangeRowProps {
  title: string;
  validationLabel: string;
  tabLabel: string;
  fromLabel: string;
  toLabel: string;
  value: RangeFieldParts;
  hasSpreadsheet?: boolean;
  onChange: (next: RangeFieldParts) => void;
}

function RangeFieldRow({
  title,
  validationLabel,
  tabLabel,
  fromLabel,
  toLabel,
  value,
  hasSpreadsheet = true,
  onChange,
}: RangeRowProps) {
  const baseId = useId();
  const tabId = `${baseId}-tab`;
  const fromId = `${baseId}-from`;
  const toId = `${baseId}-to`;
  const inlineError = getRangeValidationError(validationLabel, value, {
    allowEmptyWhenUnconfigured: !hasSpreadsheet,
  });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <Label htmlFor={tabId} className="text-xs text-muted-foreground">
            {tabLabel}
          </Label>
          <p className="mb-1 text-xs font-medium">{title}</p>
          <Input
            id={tabId}
            aria-label={tabLabel}
            value={value.tab}
            onChange={(event) => onChange({ ...value, tab: event.target.value })}
            className="h-8 font-mono text-xs"
          />
        </div>
        <div className="sm:col-span-3">
          <Label
            htmlFor={fromId}
            className="mb-1 block text-xs text-muted-foreground"
          >
            Từ ô
          </Label>
          <Input
            id={fromId}
            aria-label={fromLabel}
            aria-invalid={Boolean(inlineError)}
            value={value.fromCell}
            onChange={(event) =>
              onChange({ ...value, fromCell: event.target.value })
            }
            placeholder="A1"
            className="h-8 font-mono text-xs tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <Label
            htmlFor={toId}
            className="mb-1 block text-xs text-muted-foreground"
          >
            Đến ô
          </Label>
          <Input
            id={toId}
            aria-label={toLabel}
            aria-invalid={Boolean(inlineError)}
            value={value.toCell}
            onChange={(event) =>
              onChange({ ...value, toCell: event.target.value })
            }
            placeholder="Z"
            className="h-8 font-mono text-xs tabular-nums"
          />
        </div>
      </div>
      {inlineError ? (
        <p role="alert" className="text-xs text-destructive">
          {inlineError}
        </p>
      ) : null}
    </div>
  );
}

interface SettingsEditorProps {
  initialData: SheetSettingsResponse;
  onSaved: (nextData: SheetSettingsResponse) => Promise<void>;
}

function SettingsEditor({ initialData, onSaved }: SettingsEditorProps) {
  const [form, setForm] = useState<SettingsFormState>(() =>
    buildFormStateFromResponse(initialData),
  );
  const [activeTab, setActiveTab] = useState<SettingsTabKey>('retail');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasRetailUrl = Boolean(form.retailUrl.trim());
  const hasMainUrl = Boolean(form.mainUrl.trim());
  const hasTendersUrl = Boolean(form.tendersUrl.trim());
  const hasChemicalTendersUrl = Boolean(form.chemicalTendersUrl.trim());

  const handleSave = async () => {
    const built = buildUpdatePayloadFromForm(form);
    if (!built.ok) {
      if (built.tab) {
        setActiveTab(built.tab);
      }
      setSubmitError(built.error);
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const updated = await settingsService.updateSheetSettings(built.payload);
      await onSaved(updated);
      toast.success('Đã lưu cấu hình Google Sheets và làm mới quyền.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Lưu cấu hình thất bại.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const resetData = await settingsService.resetSheetSettings();
      await onSaved(resetData);
      toast.success('Đã khôi phục cấu hình mặc định từ hệ thống.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Khôi phục mặc định thất bại.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">
              Cấu hình Nguồn Dữ Liệu Google Sheets
            </h2>
            <Badge
              variant={initialData.source === 'kv' ? 'default' : 'secondary'}
            >
              {initialData.source === 'kv'
                ? 'Đang dùng cấu hình KV'
                : 'Mặc định hệ thống'}
            </Badge>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatUpdatedAt(initialData.updatedAt)}
            </span>
          </div>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            Quản lý link file Google Sheets, vùng lấy dữ liệu (từ ô đến ô) và
            Ngày tổng hợp áp dụng chung cho toàn bộ nhân viên đã đăng nhập.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => void handleReset()}
          >
            <RotateCcwIcon />
            Khôi phục mặc định
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSave()}
          >
            <SaveIcon />
            Lưu cấu hình
          </Button>
        </div>
      </div>

      {submitError ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {submitError}
        </p>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ngày tổng hợp</CardTitle>
          <CardDescription className="max-w-[65ch]">
            Dùng làm mốc ngày đối chiếu hạn sử dụng (
            {initialData.constants.criticalExpiryDays} /{' '}
            {initialData.constants.warningExpiryDays} ngày) tại màn Kho Chính
            và hiển thị kỳ chốt số liệu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <Label htmlFor="summary-date" className="text-xs">
              Ngày tổng hợp
            </Label>
            <Input
              id="summary-date"
              aria-label="Ngày tổng hợp"
              type="date"
              value={form.summaryDate}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, summaryDate: event.target.value }))
              }
              className="h-9 w-44 font-mono text-xs tabular-nums"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Link Google Sheets &amp; Vùng dữ liệu (Từ ô đến ô)
          </CardTitle>
          <CardDescription className="max-w-[65ch]">
            Có thể dán nguyên URL Google Sheets, ID file, hoặc để trống nếu phân
            hệ chưa sử dụng. Vùng lấy dữ liệu yêu cầu bắt đầu tại cột A (ví dụ
            A1:Z hoặc A3:Z500).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(next) => setActiveTab(next as SettingsTabKey)}
          >
            <TabsList className="flex-wrap">
              <TabsTrigger value="retail">Kho Lẻ</TabsTrigger>
              <TabsTrigger value="main">Kho Chính</TabsTrigger>
              <TabsTrigger value="tenders">Thầu &amp; Tiếp Liệu</TabsTrigger>
              <TabsTrigger value="chemicalTenders">Hóa chất XN (HCXN)</TabsTrigger>
            </TabsList>

            <TabsContent value="retail" className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="retail-url"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Link hoặc ID Google Sheet Kho Lẻ
                </Label>
                <Input
                  id="retail-url"
                  aria-label="Link hoặc ID Google Sheet Kho Lẻ"
                  value={form.retailUrl}
                  placeholder="Để trống nếu chưa dùng hoặc dán link Google Sheets..."
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      retailUrl: event.target.value,
                    }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <RangeFieldRow
                title="Bảng tổng hợp Kho Lẻ (XNT_KHOLE)"
                validationLabel="Kho Lẻ (XNT_KHOLE)"
                tabLabel="Tên tab bảng tổng hợp Kho Lẻ"
                fromLabel="Từ ô bảng tổng hợp Kho Lẻ"
                toLabel="Đến ô bảng tổng hợp Kho Lẻ"
                value={form.retailSummary}
                hasSpreadsheet={hasRetailUrl}
                onChange={(retailSummary) =>
                  setForm((prev) => ({ ...prev, retailSummary }))
                }
              />
              <RangeFieldRow
                title="Sổ chi tiết xuất / hoàn (nhap_su_dung kho le)"
                validationLabel="Kho Lẻ (nhap_su_dung kho le)"
                tabLabel="Tên tab lịch sử Kho Lẻ"
                fromLabel="Từ ô lịch sử Kho Lẻ"
                toLabel="Đến ô lịch sử Kho Lẻ"
                value={form.retailHistory}
                hasSpreadsheet={hasRetailUrl}
                onChange={(retailHistory) =>
                  setForm((prev) => ({ ...prev, retailHistory }))
                }
              />
            </TabsContent>

            <TabsContent value="main" className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="main-url"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Link hoặc ID Google Sheet Kho Chính
                </Label>
                <Input
                  id="main-url"
                  aria-label="Link hoặc ID Google Sheet Kho Chính"
                  value={form.mainUrl}
                  placeholder="Để trống nếu chưa dùng hoặc dán link Google Sheets..."
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      mainUrl: event.target.value,
                    }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <RangeFieldRow
                title="Bảng tổng hợp Kho Chính (TongHop)"
                validationLabel="Kho Chính (TongHop)"
                tabLabel="Tên tab TongHop Kho Chính"
                fromLabel="Từ ô TongHop Kho Chính"
                toLabel="Đến ô TongHop Kho Chính"
                value={form.mainSummary}
                hasSpreadsheet={hasMainUrl}
                onChange={(mainSummary) =>
                  setForm((prev) => ({ ...prev, mainSummary }))
                }
              />
              <RangeFieldRow
                title="Sổ nhập kho (NhapKho)"
                validationLabel="Kho Chính (NhapKho)"
                tabLabel="Tên tab NhapKho"
                fromLabel="Từ ô NhapKho"
                toLabel="Đến ô NhapKho"
                value={form.mainInbound}
                hasSpreadsheet={hasMainUrl}
                onChange={(mainInbound) =>
                  setForm((prev) => ({ ...prev, mainInbound }))
                }
              />
              <RangeFieldRow
                title="Sổ xuất kho (XuatKho)"
                validationLabel="Kho Chính (XuatKho)"
                tabLabel="Tên tab XuatKho"
                fromLabel="Từ ô XuatKho"
                toLabel="Đến ô XuatKho"
                value={form.mainOutbound}
                hasSpreadsheet={hasMainUrl}
                onChange={(mainOutbound) =>
                  setForm((prev) => ({ ...prev, mainOutbound }))
                }
              />
              <RangeFieldRow
                title="Danh mục vật tư (DM_VatTu)"
                validationLabel="Kho Chính (DM_VatTu)"
                tabLabel="Tên tab DM_VatTu"
                fromLabel="Từ ô DM_VatTu"
                toLabel="Đến ô DM_VatTu"
                value={form.mainCatalog}
                hasSpreadsheet={hasMainUrl}
                onChange={(mainCatalog) =>
                  setForm((prev) => ({ ...prev, mainCatalog }))
                }
              />
            </TabsContent>

            <TabsContent value="tenders" className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="tenders-url"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Link hoặc ID Google Sheet Thầu &amp; Tiếp Liệu
                </Label>
                <Input
                  id="tenders-url"
                  aria-label="Link hoặc ID Google Sheet Thầu & Tiếp Liệu"
                  value={form.tendersUrl}
                  placeholder="Để trống nếu chưa dùng hoặc dán link Google Sheets..."
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      tendersUrl: event.target.value,
                    }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <RangeFieldRow
                title="Danh sách Gói thầu / Hợp đồng"
                validationLabel="Thầu (Gói thầu)"
                tabLabel="Tên tab Gói thầu"
                fromLabel="Từ ô Gói thầu"
                toLabel="Đến ô Gói thầu"
                value={form.tendersContracts}
                hasSpreadsheet={hasTendersUrl}
                onChange={(tendersContracts) =>
                  setForm((prev) => ({ ...prev, tendersContracts }))
                }
              />
              <RangeFieldRow
                title="Danh mục vật tư trúng thầu (VTTH)"
                validationLabel="Thầu (VTTH)"
                tabLabel="Tên tab VTTH"
                fromLabel="Từ ô VTTH"
                toLabel="Đến ô VTTH"
                value={form.tendersItems}
                hasSpreadsheet={hasTendersUrl}
                onChange={(tendersItems) =>
                  setForm((prev) => ({ ...prev, tendersItems }))
                }
              />
            </TabsContent>

            <TabsContent value="chemicalTenders" className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="chemical-tenders-url"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Link hoặc ID Google Sheet Hóa chất XN
                </Label>
                <Input
                  id="chemical-tenders-url"
                  aria-label="Link hoặc ID Google Sheet Hóa chất XN"
                  value={form.chemicalTendersUrl}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      chemicalTendersUrl: event.target.value,
                    }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <RangeFieldRow
                title="Danh sách Gói thầu / Hợp đồng (HCXN)"
                validationLabel="Hóa chất XN (Gói thầu)"
                tabLabel="Tên tab Gói thầu HCXN"
                fromLabel="Từ ô Gói thầu HCXN"
                toLabel="Đến ô Gói thầu HCXN"
                value={form.chemicalTendersContracts}
                hasSpreadsheet={hasChemicalTendersUrl}
                onChange={(chemicalTendersContracts) =>
                  setForm((prev) => ({ ...prev, chemicalTendersContracts }))
                }
              />
              <RangeFieldRow
                title="Danh mục Hóa chất xét nghiệm (Ban nhap thong tin HCXN)"
                validationLabel="Hóa chất XN (HCXN)"
                tabLabel="Tên tab HCXN"
                fromLabel="Từ ô HCXN"
                toLabel="Đến ô HCXN"
                value={form.chemicalTendersItems}
                hasSpreadsheet={hasChemicalTendersUrl}
                onChange={(chemicalTendersItems) =>
                  setForm((prev) => ({ ...prev, chemicalTendersItems }))
                }
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Quy tắc &amp; Ngưỡng tham khảo (Chỉ đọc)
          </CardTitle>
          <CardDescription className="max-w-[65ch]">
            Các hằng số nghiệp vụ đang được hệ thống áp dụng cố định khi phân
            tích dữ liệu.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-2 font-mono tabular-nums">
            <Badge variant="outline">
              Tồn thấp &lt;= {initialData.constants.lowStockThreshold}
            </Badge>
            <Badge variant="destructive">
              Cận date đỏ &lt;= {initialData.constants.criticalExpiryDays} ngày
            </Badge>
            <Badge variant="secondary">
              Sắp hết hạn &lt;= {initialData.constants.warningExpiryDays} ngày
            </Badge>
            <Badge variant="outline">
              Cache {Math.round(initialData.constants.cacheTtlMs / 1000)}s
            </Badge>
          </div>

          <div className="space-y-1.5">
            <p className="font-medium text-muted-foreground">
              Nhãn Khoa Ngũ Quan / Tủ trực:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {initialData.constants.noteBadges.map((badge) => (
                <Badge key={badge} variant="secondary">
                  {badge}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-medium text-muted-foreground">
              Khoa / Phòng mặc định (XNT_KHOLE):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {initialData.constants.defaultDepartments.map((dept) => (
                <Badge key={dept} variant="outline">
                  {dept}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  const { mutate: globalMutate } = useSWRConfig();
  const { refreshPermissions } = useAuthMe();
  const { data, error, isLoading, mutate } = useSheetSettings();

  const handleSaved = async (nextData: SheetSettingsResponse) => {
    await globalMutate(() => true, undefined, { revalidate: false });
    await mutate(nextData, { revalidate: false });
    await refreshPermissions();
  };

  if (isLoading && !data) {
    return SETTINGS_LOADING_SKELETON;
  }

  if (error && !data) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Không thể tải cấu hình Sheet</CardTitle>
          <CardDescription className="max-w-[65ch]">
            {error instanceof Error ? error.message : 'Lỗi kết nối med-api.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void mutate()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <SettingsEditor
      key={`${data.source}-${data.updatedAt ?? 'default'}-${data.summaryDate}`}
      initialData={data}
      onSaved={handleSaved}
    />
  );
}
