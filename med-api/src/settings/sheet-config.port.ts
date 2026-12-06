import type { StoredSheetConfig } from './sheet-config.types';

export const SHEET_CONFIG_PORT = Symbol('SHEET_CONFIG_PORT');

export interface SheetConfigPort {
  read(): Promise<StoredSheetConfig | null>;
  write(config: StoredSheetConfig): Promise<void>;
  clear(): Promise<void>;
}
