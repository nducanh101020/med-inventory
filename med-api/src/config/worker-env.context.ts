import { AsyncLocalStorage } from 'node:async_hooks';

export interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface WorkerEnvBindings {
  MED_CONFIG_KV?: KvNamespaceLike;
  [key: string]: unknown;
}

export interface WorkerRequestContext {
  env: WorkerEnvBindings;
  ctx?: unknown;
}

export const workerEnvStorage = new AsyncLocalStorage<WorkerRequestContext>();
