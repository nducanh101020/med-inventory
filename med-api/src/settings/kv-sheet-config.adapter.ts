import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  type KvNamespaceLike,
  workerEnvStorage,
} from '../config/worker-env.context';
import type { SheetConfigPort } from './sheet-config.port';
import { storedSheetConfigSchema } from './sheet-config.schema';
import type { StoredSheetConfig } from './sheet-config.types';

const KV_SETTINGS_KEY = 'settings:sheets:v1';

@Injectable()
export class KvSheetConfigAdapter implements SheetConfigPort {
  private readonly logger = new Logger(KvSheetConfigAdapter.name);
  private fallbackPayload: StoredSheetConfig | null = null;

  private getKvNamespace(): KvNamespaceLike | undefined {
    return workerEnvStorage.getStore()?.env?.MED_CONFIG_KV;
  }

  async read(): Promise<StoredSheetConfig | null> {
    const kv = this.getKvNamespace();
    if (!kv) {
      return this.fallbackPayload;
    }

    let raw: string | null;
    try {
      raw = await kv.get(KV_SETTINGS_KEY);
    } catch (error) {
      this.logger.warn(
        `Failed to read ${KV_SETTINGS_KEY} from MED_CONFIG_KV; falling back to env defaults: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }

    if (!raw) {
      return null;
    }

    try {
      const parsed = storedSheetConfigSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        this.logger.warn(
          `Invalid ${KV_SETTINGS_KEY} payload in MED_CONFIG_KV; ignoring corrupted entry`,
        );
        return null;
      }
      return parsed.data;
    } catch {
      this.logger.warn(
        `Malformed JSON in ${KV_SETTINGS_KEY}; ignoring corrupted entry`,
      );
      return null;
    }
  }

  async write(config: StoredSheetConfig): Promise<void> {
    const kv = this.getKvNamespace();
    if (!kv) {
      this.fallbackPayload = config;
      return;
    }

    try {
      await kv.put(KV_SETTINGS_KEY, JSON.stringify(config));
    } catch (error) {
      this.logger.error(
        `Failed to write ${KV_SETTINGS_KEY} to MED_CONFIG_KV`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Failed to persist sheet settings to Cloudflare KV',
      );
    }
  }

  async clear(): Promise<void> {
    const kv = this.getKvNamespace();
    if (!kv) {
      this.fallbackPayload = null;
      return;
    }

    try {
      await kv.delete(KV_SETTINGS_KEY);
    } catch (error) {
      this.logger.error(
        `Failed to delete ${KV_SETTINGS_KEY} from MED_CONFIG_KV`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Failed to reset sheet settings in Cloudflare KV',
      );
    }
  }
}
