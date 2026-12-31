import dns from 'node:dns';
import { on, once } from 'node:events';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { Server } from 'node:http';
import { mock } from 'node:test';
import zlib from 'node:zlib';

if (process.env.CONTAINER_PLAN_FAILURE) {
  const { readFile } = fs;
  mock.method(fs, 'readFile', (path, ...options) => {
    if (path === process.env.CORE_JS_MANIFEST_PATH) process.send('manifest read');
    return readFile(path, ...options);
  });
  syncBuiltinESMExports();
}

if (process.env.CONTAINER_HOLD_CLOSE) {
  const { close } = Server.prototype;
  const { readdir } = fs;
  mock.method(fs, 'readdir', (path, ...args) => {
    if (path === process.env.CORE_JS_RELEASES_DIR) process.send('scan');
    return readdir(path, ...args);
  });
  syncBuiltinESMExports();
  mock.method(Server.prototype, 'close', function (...args) {
    process.send('closing');
    process.once('message', () => close.apply(this, args));
    return this;
  });
}

if (process.env.CONTAINER_HOLD_LOOKUP) {
  process.on('unhandledRejection', () => process.send('unhandled rejection'));
  process.once('SIGINT', () => process.send('shutdown received'));
  const pending = mock.method(dns, 'lookup', async (...args) => {
    pending.mock.restore();
    syncBuiltinESMExports();
    process.send('lookup');
    await once(process, 'message');
    // eslint-disable-next-line node/prefer-promises/dns -- Resume net.Server.listen's callback-based lookup.
    dns.lookup('127.0.0.1', ...args.slice(1));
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

const failBucket = process.env.CONTAINER_BUCKET_FAILURE;
if (failBucket) {
  const { gzip } = zlib;
  let baseline = true;
  mock.method(zlib, 'gzip', (...args) => {
    if (!baseline) throw new Error('fixture compression failed');
    baseline = false;
    return gzip(...args);
  });
  syncBuiltinESMExports();
}

const { default: startContainer } = await import('../../packages/core-js-service-container/start-container.js');
await startContainer(failBucket ? undefined : {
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
}).catch(error => {
  if (!process.env.CONTAINER_HOLD_LOOKUP) throw error;
  process.send(error.code);
  process.exitCode = 1;
});
