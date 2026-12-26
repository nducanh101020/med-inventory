import type { TenderSourceFormatPreset } from '../settings/sheet-config.types';

export interface TenderSourceSummary {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
}

export interface TenderContract {
  stt: number;
  tenderName: string;
  partTitle: string;
  partCode: string;
  planDecision: string;
  plannedValueVnd: number | null;
  awardDecision: string;
  hospitalAwardDecision: string;
  negotiationRef: string;
  supplier: string;
  taxId: string;
  contractNumber: string;
  signedDate: string | null;
  liquidatedDate: string | null;
  contractValueVnd: number | null;
  acceptedValueVnd: number | null;
  liquidatedValueVnd: number | null;
  remainingValueVnd: number | null;
  valueInWords: string;
}

export interface TenderItem {
  supplier: string;
  partCode: string;
  code: string;
  contractNumber: string;
  unit: string;
  requestingDepartments: string;
  description: string;
  tradeName?: string;
  unitPriceVnd: number | null;
  awardedQty: number | null;
  extraOptionQty: number | null;
  calledQty: number | null;
  executedQty: number | null;
  remainingQty: number | null;
  executedPercent: number | null;
}

export interface TenderKpis {
  totalPackages: number;
  totalContractValueVnd: number;
  totalItems: number;
  parts: string[];
  suppliers: string[];
}

export type TendersScreen = 'tenders' | 'chemical-tenders' | 'custom-tender';

export type TendersResponse =
  | {
      status: 'OK';
      contracts: TenderContract[];
      items: TenderItem[];
      kpis: TenderKpis;
      source?: TenderSourceSummary;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: TendersScreen;
      source?: TenderSourceSummary;
      message: string;
    }
  | {
      status: 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: TendersScreen;
      source?: TenderSourceSummary;
      message: string;
    };

export type InvoiceSourceStatus =
  | 'OK'
  | 'NOT_CONFIGURED'
  | 'PERMISSION_DENIED'
  | 'ERROR';

export interface MonthlyInvoicePoint {
  month: string;
  vtAmountVnd: number;
  hcAmountVnd: number;
  vtCount: number;
  hcCount: number;
  totalAmountVnd: number;
}

export interface MonthlyInvoiceSourceMeta {
  status: InvoiceSourceStatus;
  spreadsheetId: string;
  range: string;
  message?: string;
}

export interface MonthlyInvoicesResponse {
  status: 'OK';
  months: MonthlyInvoicePoint[];
  totals: {
    vtAmountVnd: number;
    hcAmountVnd: number;
    totalAmountVnd: number;
  };
  sources: {
    vt: MonthlyInvoiceSourceMeta;
    hc: MonthlyInvoiceSourceMeta;
  };
  meta: {
    cachedAt: string;
  };
}
