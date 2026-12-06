import { Injectable, Optional } from '@nestjs/common';
import {
  type KvNamespaceLike,
  workerEnvStorage,
} from '../config/worker-env.context';
import type { SheetConfigPort } from './sheet-config.port';
import type { StoredSheetConfig } from './sheet-config.types';

const KV_SETTINGS_KEY = 'settings:sheets:v1';

@Injectable()
export class KvSheetConfigAdapter implements SheetConfigPort {
  private fallbackPayload: StoredSheetConfig | null = null;

  constructor(
    @Optional()
    private readonly resolveKv: () => KvNamespaceLike | undefined = () =>
      workerEnvStorage.getStore()?.env?.MED_CONFIG_KV,
  ) {}

  async read(): Promise<StoredSheetConfig | null> {
    const kv = this.resolveKv();
    if (!kv) {
      return this.fallbackPayload;
    }

    const raw = await kv.get(KV_SETTINGS_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as StoredSheetConfig;
    } catch {
      return null;
    }
  }

  async write(config: StoredSheetConfig): Promise<void> {
    const kv = this.resolveKv();
    if (!kv) {
      this.fallbackPayload = config;
      return;
    }
    await kv.put(KV_SETTINGS_KEY, JSON.stringify(config));
  }

  async clear(): Promise<void> {
    const kv = this.resolveKv();
    if (!kv) {
      this.fallbackPayload = null;
      return;
    }
    await kv.delete(KV_SETTINGS_KEY);
  }
}
