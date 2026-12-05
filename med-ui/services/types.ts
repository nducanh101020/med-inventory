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
