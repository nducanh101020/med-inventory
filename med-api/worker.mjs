import { AsyncLocalStorage } from 'node:async_hooks';
import { httpServerHandler } from 'cloudflare:node';
import workerApp from './dist/worker.js';

const createNestHttpServer =
  workerApp.createNestHttpServer ?? workerApp.default?.createNestHttpServer;

export const workerContextStorage =
  workerApp.workerEnvStorage ?? workerApp.default?.workerEnvStorage;

if (!workerContextStorage) {
  throw new Error(
    'workerEnvStorage export is missing from ./dist/worker.js; rebuild med-api.',
  );
}

let handlerPromise = null;

function getOrCreateHandler(env) {
  if (!handlerPromise) {
    handlerPromise = createNestHttpServer(env)
      .then((server) => httpServerHandler(server))
      .catch((error) => {
        handlerPromise = null;
        throw error;
      });
  }
  return handlerPromise;
}

export default {
  async fetch(request, env, ctx) {
    const handler = await getOrCreateHandler(env);
    return workerContextStorage.run({ env, ctx }, () =>
      handler.fetch(request, env, ctx),
    );
  },
};
