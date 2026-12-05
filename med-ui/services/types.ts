export type ScreenPermission =
  | { status: 'granted'; spreadsheetId: string }
  | {
      status: 'denied';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND' | 'NOT_CONFIGURED';
    };

export interface AuthUserProfile {
  sub: string;
  email: string;
  name?: string;
}

export interface ScreenPermissionMatrix {
  tenders: ScreenPermission;
  retailWarehouse: ScreenPermission;
  mainWarehouse: ScreenPermission;
}

export interface AuthMeResponse {
  user: AuthUserProfile;
  permissions: ScreenPermissionMatrix;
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
  unitPriceVnd: number | null;
  awardedQty: number | null;
  extraOptionQty: number | null;
  calledQty: number | null;
  executedQty: number | null;
  remainingQty: number | null;
  executedPercent: number | null;
  exhaustionAlertQty: null;
  exhaustionAlertStatus: 'UNLINKED';
}

export interface TenderKpis {
  totalPackages: number;
  totalContractValueVnd: number;
  totalItems: number;
  parts: string[];
  suppliers: string[];
}

export type TendersResponse =
  | {
      status: 'OK';
      contracts: TenderContract[];
      items: TenderItem[];
      kpis: TenderKpis;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'tenders';
      message: string;
    };
