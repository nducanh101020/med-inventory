'use client';

import { PlusIcon, RotateCcwIcon, SaveIcon, Trash2Icon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { SELECT_CONTROL_CLASS } from '@/components/shared/inventory-data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthMe } from '@/hooks/use-auth-me';
import { useSheetSettings } from '@/hooks/use-sheet-settings';
import { settingsService } from '@/services/settings.service';
import type {
  SheetSettingsResponse,
  TenderSourceFormatPreset,
} from '@/services/types';
import {
  buildFormStateFromResponse,
  buildUpdatePayloadFromForm,
  createEmptyTenderSourceItem,
  getDefaultTenderSourceRanges,
  getRangeValidationError,
  type RangeFieldParts,
  type SettingsFormState,
  type SettingsTabKey,
  slugifyTenderSourceId,
  type TenderSourceFormItem,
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
  anyStartColumn?: boolean;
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
  anyStartColumn = false,
  onChange,
}: RangeRowProps) {
  const baseId = useId();
  const tabId = `${baseId}-tab`;
  const fromId = `${baseId}-from`;
  const toId = `${baseId}-to`;
  const inlineError = getRangeValidationError(validationLabel, value, {
    allowEmptyWhenUnconfigured: !hasSpreadsheet,
    anyStartColumn,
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

  const handleUpdateTenderSource = (
    key: string,
    updater: (item: TenderSourceFormItem) => TenderSourceFormItem,
  ) => {
    setForm((prev) => ({
      ...prev,
      tenderSources: prev.tenderSources.map((item) =>
        item.key === key ? updater(item) : item,
      ),
    }));
  };

  const handleAddTenderSource = () => {
    setForm((prev) => ({
      ...prev,
      tenderSources: [
        ...prev.tenderSources,
        createEmptyTenderSourceItem(prev.tenderSources.length + 1),
      ],
    }));
  };

  const handleRemoveTenderSource = (key: string) => {
    setForm((prev) => ({
      ...prev,
      tenderSources: prev.tenderSources.filter((item) => item.key !== key),
    }));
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
              <TabsTrigger value="orderConfirmation">
                Xác nhận gọi hàng
              </TabsTrigger>
              <TabsTrigger value="tenderSources">Nguồn Thầu mở rộng</TabsTrigger>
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
              <div className="space-y-3 rounded-lg border border-dashed border-border p-3">
                <div>
                  <Label
                    htmlFor="main-dept-usage-url"
                    className="mb-1.5 block text-xs text-muted-foreground"
                  >
                    Link hoặc ID Google Sheet Tình hình sử dụng khoa/phòng (để trống sẽ lấy theo file Kho Lẻ)
                  </Label>
                  <Input
                    id="main-dept-usage-url"
                    aria-label="Link hoặc ID Google Sheet Tình hình sử dụng khoa phòng"
                    value={form.mainDeptUsageUrl}
                    placeholder="Để trống để dùng chung file Kho Lẻ hoặc dán link Google Sheets..."
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        mainDeptUsageUrl: event.target.value,
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <RangeFieldRow
                  title="Bảng sử dụng các khoa (BC_SU_DUNG_CAC_KHOA_KHO_CHINH)"
                  validationLabel="Kho Chính (BC_SU_DUNG_CAC_KHOA_KHO_CHINH)"
                  tabLabel="Tên tab BC_SU_DUNG_CAC_KHOA_KHO_CHINH"
                  fromLabel="Từ ô BC_SU_DUNG_CAC_KHOA_KHO_CHINH"
                  toLabel="Đến ô BC_SU_DUNG_CAC_KHOA_KHO_CHINH"
                  value={form.mainDeptUsageRange}
                  hasSpreadsheet={false}
                  anyStartColumn
                  onChange={(mainDeptUsageRange) =>
                    setForm((prev) => ({ ...prev, mainDeptUsageRange }))
                  }
                />
              </div>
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
              <RangeFieldRow
                title="Bảng hóa đơn nhập VT (Hoa don - VT)"
                validationLabel="Thầu (Hóa đơn VT)"
                tabLabel="Tên tab Hóa đơn VT"
                fromLabel="Từ ô Hóa đơn VT"
                toLabel="Đến ô Hóa đơn VT"
                value={form.tendersInvoice}
                hasSpreadsheet={false}
                onChange={(tendersInvoice) =>
                  setForm((prev) => ({ ...prev, tendersInvoice }))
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
              <RangeFieldRow
                title="Bảng hóa đơn nhập HC (Hoá đơn HC)"
                validationLabel="Hóa chất XN (Hoá đơn HC)"
                tabLabel="Tên tab Hoá đơn HC"
                fromLabel="Từ ô Hoá đơn HC"
                toLabel="Đến ô Hoá đơn HC"
                value={form.chemicalTendersInvoice}
                hasSpreadsheet={false}
                onChange={(chemicalTendersInvoice) =>
                  setForm((prev) => ({ ...prev, chemicalTendersInvoice }))
                }
              />
            </TabsContent>

            <TabsContent value="orderConfirmation" className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="order-confirmation-url"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Link hoặc ID Google Sheet Xác nhận gọi hàng
                </Label>
                <Input
                  id="order-confirmation-url"
                  aria-label="Link hoặc ID Google Sheet Xác nhận gọi hàng"
                  value={form.orderConfirmationUrl}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      orderConfirmationUrl: event.target.value,
                    }))
                  }
                  className="font-mono text-xs"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Dùng chung cho cả VTTH và HCXN. Hệ thống chỉ ghi nối dòng
                  (append-only) vào tab đã cấu hình khi người dùng bấm Xác nhận
                  gọi hàng.
                </p>
              </div>
              <RangeFieldRow
                title="Tab nhật ký xác nhận gọi hàng"
                validationLabel="Xác nhận gọi hàng"
                tabLabel="Tên tab Xác nhận gọi hàng"
                fromLabel="Từ ô Xác nhận gọi hàng"
                toLabel="Đến ô Xác nhận gọi hàng"
                value={form.orderConfirmationRange}
                hasSpreadsheet={Boolean(form.orderConfirmationUrl.trim())}
                onChange={(orderConfirmationRange) =>
                  setForm((prev) => ({ ...prev, orderConfirmationRange }))
                }
              />
            </TabsContent>

            <TabsContent value="tenderSources" className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">
                    Danh sách nguồn Google Sheet gói thầu mở rộng
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Khai báo thêm các gói thầu tương đương VTTH hoặc HCXN và
                    tùy chọn ghim lên Sidebar.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddTenderSource}
                >
                  <PlusIcon />
                  Thêm nguồn thầu
                </Button>
              </div>

              {form.tenderSources.length === 0 ? (
                <p className="rounded-lg border border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                  Chưa có nguồn thầu mở rộng nào. Bấm &quot;Thêm nguồn thầu&quot;
                  để khai báo file gói thầu mới.
                </p>
              ) : (
                <div className="space-y-4">
                  {form.tenderSources.map((source, index) => {
                    const n = index + 1;
                    const displayName = source.name.trim() || `Nguồn #${n}`;
                    const nameId = `tender-source-name-${source.key}`;
                    const slugId = `tender-source-id-${source.key}`;
                    const presetId = `tender-source-preset-${source.key}`;
                    const linkId = `tender-source-link-${source.key}`;
                    const pinId = `tender-source-pin-${source.key}`;

                    return (
                      <div
                        key={source.key}
                        className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">
                              Nguồn #{n}: {displayName}
                            </span>
                            <Badge variant="outline">
                              {source.formatPreset === 'hcxn' ? 'HCXN' : 'VTTH'}
                            </Badge>
                            {source.pinnedToSidebar ? (
                              <Badge variant="secondary">Ghim Sidebar</Badge>
                            ) : null}
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Xóa nguồn ${displayName}`}
                            onClick={() => handleRemoveTenderSource(source.key)}
                          >
                            <Trash2Icon />
                            Xóa nguồn
                          </Button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-5">
                            <Label
                              htmlFor={nameId}
                              className="mb-1.5 block text-xs text-muted-foreground"
                            >
                              Tên nguồn thầu {n}
                            </Label>
                            <Input
                              id={nameId}
                              aria-label={`Tên nguồn thầu ${n}`}
                              value={source.name}
                              placeholder="Ví dụ: Gói VTTH Chuyên khoa 2027"
                              onChange={(event) => {
                                const nextName = event.target.value;
                                handleUpdateTenderSource(source.key, (prev) => ({
                                  ...prev,
                                  name: nextName,
                                  id:
                                    !prev.isPersisted && !prev.idManuallyEdited
                                      ? slugifyTenderSourceId(nextName)
                                      : prev.id,
                                }));
                              }}
                              className="text-xs"
                            />
                          </div>

                          <div className="sm:col-span-4">
                            <Label
                              htmlFor={slugId}
                              className="mb-1.5 block text-xs text-muted-foreground"
                            >
                              Mã định danh {n} (slug)
                            </Label>
                            <Input
                              id={slugId}
                              aria-label={`Mã định danh ${n}`}
                              value={source.id}
                              disabled={source.isPersisted}
                              placeholder="goi-vtth-2027"
                              onChange={(event) => {
                                const nextId = event.target.value;
                                handleUpdateTenderSource(source.key, (prev) => ({
                                  ...prev,
                                  id: nextId,
                                  idManuallyEdited: true,
                                }));
                              }}
                              className="font-mono text-xs"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <Label
                              htmlFor={presetId}
                              className="mb-1.5 block text-xs text-muted-foreground"
                            >
                              Mẫu định dạng nguồn {n}
                            </Label>
                            <select
                              id={presetId}
                              aria-label={`Mẫu định dạng nguồn ${n}`}
                              value={source.formatPreset}
                              onChange={(event) => {
                                const nextPreset = event.target
                                  .value as TenderSourceFormatPreset;
                                const defaults =
                                  getDefaultTenderSourceRanges(nextPreset);
                                handleUpdateTenderSource(source.key, (prev) => ({
                                  ...prev,
                                  formatPreset: nextPreset,
                                  contractsRange: defaults.contractsRange,
                                  itemsRange: defaults.itemsRange,
                                }));
                              }}
                              className={`${SELECT_CONTROL_CLASS} w-full`}
                            >
                              <option value="vtth">
                                Vật tư tiêu hao (VTTH)
                              </option>
                              <option value="hcxn">
                                Hóa chất xét nghiệm (HCXN)
                              </option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <Label
                            htmlFor={linkId}
                            className="mb-1.5 block text-xs text-muted-foreground"
                          >
                            Link hoặc ID Google Sheet nguồn {n}
                          </Label>
                          <Input
                            id={linkId}
                            aria-label={`Link hoặc ID Google Sheet nguồn ${n}`}
                            value={source.spreadsheetUrl}
                            placeholder="https://docs.google.com/spreadsheets/d/..."
                            onChange={(event) =>
                              handleUpdateTenderSource(source.key, (prev) => ({
                                ...prev,
                                spreadsheetUrl: event.target.value,
                              }))
                            }
                            className="font-mono text-xs"
                          />
                        </div>

                        <RangeFieldRow
                          title="Danh sách Gói thầu / Hợp đồng"
                          validationLabel={`${displayName} (Gói thầu)`}
                          tabLabel={`Tên tab gói thầu nguồn ${n}`}
                          fromLabel={`Từ ô gói thầu nguồn ${n}`}
                          toLabel={`Đến ô gói thầu nguồn ${n}`}
                          value={source.contractsRange}
                          onChange={(contractsRange) =>
                            handleUpdateTenderSource(source.key, (prev) => ({
                              ...prev,
                              contractsRange,
                            }))
                          }
                        />

                        <RangeFieldRow
                          title="Danh mục mặt hàng chi tiết"
                          validationLabel={`${displayName} (Danh mục)`}
                          tabLabel={`Tên tab danh mục nguồn ${n}`}
                          fromLabel={`Từ ô danh mục nguồn ${n}`}
                          toLabel={`Đến ô danh mục nguồn ${n}`}
                          value={source.itemsRange}
                          onChange={(itemsRange) =>
                            handleUpdateTenderSource(source.key, (prev) => ({
                              ...prev,
                              itemsRange,
                            }))
                          }
                        />

                        <div className="flex items-center gap-2 pt-1">
                          <Checkbox
                            id={pinId}
                            checked={source.pinnedToSidebar}
                            aria-label={`Ghim lên Sidebar (${displayName})`}
                            onCheckedChange={(checked) =>
                              handleUpdateTenderSource(source.key, (prev) => ({
                                ...prev,
                                pinnedToSidebar: Boolean(checked),
                              }))
                            }
                          />
                          <Label
                            htmlFor={pinId}
                            className="cursor-pointer text-xs font-medium"
                          >
                            Ghim lên Sidebar
                          </Label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
