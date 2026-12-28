import dns from 'node:dns';
import { on, once } from 'node:events';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import startContainer from '../../packages/core-js-service-container/start-container.js';

if (process.env.CONTAINER_PLAN_FAILURE) {
  const { readFile } = fs;
  mock.method(fs, 'readFile', (path, ...options) => {
    if (path === process.env.CORE_JS_MANIFEST_PATH) process.send('manifest read');
    return readFile(path, ...options);
  });
  syncBuiltinESMExports();
}

if (process.env.CONTAINER_HOLD_LOOKUP) {
  process.once('SIGINT', () => process.send('shutdown received'));
  const pending = mock.method(dns, 'lookup', async (...args) => {
    pending.mock.restore();
    syncBuiltinESMExports();
    process.send('lookup');
    await once(process, 'message');
    // eslint-disable-next-line node/prefer-promises/dns -- Resume net.Server.listen's callback-based lookup.
    dns.lookup(...args);
  });
  syncBuiltinESMExports();
}

const disappearingManifest = process.env.CONTAINER_DISAPPEARING_MANIFEST;
if (disappearingManifest) {
  const { readFile } = fs;
  const fault = mock.method(fs, 'readFile', async (path, ...options) => {
    if (path === disappearingManifest) {
      fault.mock.restore();
      syncBuiltinESMExports();
      const target = await fs.realpath(path);
      await fs.rename(target, `${ target }.hidden`);
    }
    return readFile(path, ...options);
  });
  syncBuiltinESMExports();
}

await startContainer({
  createService({ maxParallelBuilds }) {
    if (process.env.CONTAINER_REPORT_LIMIT) process.send({ maxParallelBuilds });
    if (process.env.CONTAINER_PLAN_FAILURE) throw new Error('fixture plan failure');
    return {
      start({ signal }) {
        if (process.env.CONTAINER_REPORT_SHUTDOWN) {
          signal.addEventListener('abort', () => process.send('warm-up stopped'), { once: true });
        }
        return { ready: Promise.resolve(), warmed: Promise.resolve({ failed: [] }) };
      },
      async serveScript(request, response) {
        if (request.url === '/polyfills.js?large') {
          response.end(Buffer.alloc(8 * 1024 * 1024));
          return;
        }
        if (process.env.CONTAINER_REQUEST_FAILURE) {
          if (process.env.CONTAINER_REQUEST_FAILURE === 'after_headers') response.write('incomplete');
          throw new Error('fixture script failed');
        }
        process.send('accepted');
        for await (const [url] of on(process, 'message')) {
          if (url === request.url) break;
        }
        response.end('accepted request completed');
      },
    };
  },
});
