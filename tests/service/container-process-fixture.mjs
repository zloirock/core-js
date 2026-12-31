import dns from 'node:dns/promises';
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

if (process.env.CONTAINER_REPORT_CLOSED) {
  const { emit } = Server.prototype;
  mock.method(Server.prototype, 'emit', function (event, ...args) {
    if (event === 'connection') {
      const [socket] = args;
      socket.once('close', () => {
        socket.destroySoon = () => console.error('already closed');
        process.send('closed');
      });
    }
    return emit.call(this, event, ...args);
  });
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

const bind = process.env.CONTAINER_BIND;
if (bind) {
  const local = { address: '127.0.0.1', family: 4 };
  const other = { address: '::1', family: 6 };
  mock.method(dns, 'lookup', async () => bind === 'first unavailable' ? [other, local, local] : [local, local, other]);
  syncBuiltinESMExports();
  const { listen } = Server.prototype;
  let primary;
  mock.method(Server.prototype, 'listen', function (options, ...args) {
    if (bind !== 'all unavailable' && options.host !== other.address) {
      primary = this;
      return listen.call(this, options, ...args);
    }
    const listener = this;
    function fail(code) {
      listener.emit('error', Object.assign(new Error(code), { code }));
    }
    if (bind.startsWith('conflict')) {
      // Hold a response across the failure of the second bind.
      primary.prependOnceListener('request', (request, response) => {
        const { end } = response;
        response.end = function (...data) {
          fail('EADDRINUSE');
          setImmediate(() => {
            if (bind === 'conflict during shutdown') process.kill(process.pid, 'SIGTERM');
            setImmediate(() => end.apply(response, data));
          });
          return this;
        };
      });
      process.send('listening');
    } else queueMicrotask(() => fail(bind === 'last unavailable' ? 'EAFNOSUPPORT' : 'EADDRNOTAVAIL'));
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
    return dns.lookup(...args);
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

const { default: startContainer, loadConfig } = await import('../../packages/core-js-service-container/start-container.js');
await startContainer(await loadConfig(), failBucket ? undefined : createService).catch(error => {
  if (!process.env.CONTAINER_HOLD_LOOKUP) throw error;
  process.send(error.code);
  process.exitCode = 1;
});

function createService({ maxParallelBuilds }) {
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
}
