import type { KvNamespaceLike } from '../config/worker-env.context';

/**
 * KV namespace giả lập cho unit test: giữ giá trị trong một `Map` trong bộ nhớ.
 *
 * Dùng chung cho các spec đọc/ghi cấu hình sheet (`MED_CONFIG_KV`) để không
 * lặp lại cùng một bản sao của helper.
 *
 * Module này CHỈ dùng cho test — bị loại khỏi build production qua
 * `tsconfig.build.json`.
 */
export function createMemoryKv(): KvNamespaceLike & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
}
