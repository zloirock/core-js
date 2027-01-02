import { deepStrictEqual, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { once } from 'node:events';
import { connect } from 'node:net';
import { request } from 'node:http';
import { promisify } from 'node:util';
import { createContext, runInContext } from 'node:vm';
import { gunzip } from 'node:zlib';
import fastify from 'fastify';
import createService from '@core-js/service';
import createRuntime from '../../packages/core-js-service/service.js';
import createLifecycle from '../../packages/core-js-service-container/lifecycle.js';
import createServer from '../../packages/core-js-service-container/server.js';

const { mkdtemp, rm } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const decompress = promisify(gunzip);

async function checkUnsupportedPost(app, url) {
  // The plain text exceeds the body limit if Fastify parses it.
  for (const [type, payload] of [['application/json', '{}'], ['application/json', '{'], ['text/plain', 'text']]) {
    const result = await app.inject({ method: 'POST', url, headers: { 'content-type': type }, payload });
    strictEqual(result.statusCode, 404, `container-http-2: ignore the ${ type } body of POST ${ url }`);
  }
}

async function listen(lifecycle) {
  const app = createServer({ lifecycle, fastify: fastify({ logger: false, bodyLimit: 3 }) });
  await app.listen({ host: '127.0.0.1', port: 0 });
  const { port } = app.server.address();
  return {
    app,
    get(path, headers = {}, method = 'GET') {
      return new Promise((resolve, reject) => {
        const client = request({ host: '127.0.0.1', agent: false, port, path, headers, method }, response => {
          const chunks = [];
          response.on('data', chunk => chunks.push(chunk));
          response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
          response.on('error', reject);
        });
        client.on('error', reject);
        client.setTimeout(3000, () => client.destroy(new Error('response did not finish')));
        client.end();
      });
    },
  };
}

const status = { state: 'started', baselineReady: false, fullyWarmed: false };
const requests = [];
const logs = [];
function serveFixtureScript(rawRequest, rawResponse) {
  requests.push(rawRequest);
  rawResponse.setHeader('content-type', 'text/javascript; charset=utf-8');
  rawResponse.setHeader('cache-control', 'private, no-cache');
  rawResponse.setHeader('vary', 'user-agent, accept-encoding');
  rawResponse.setHeader('etag', '"fixture-gzip"');
  rawResponse.setHeader('content-encoding', 'gzip');
  if (rawRequest.headers['if-none-match'] === '"fixture-gzip"') {
    rawResponse.statusCode = 304;
    rawResponse.end();
  } else {
    rawResponse.end(Buffer.from([0x1F, 0x8B, 0x08]));
  }
}
const lifecycle = {
  status: () => ({ ...status }),
  get serveScript() {
    return status.baselineReady ? serveFixtureScript : undefined;
  },
};
const server = await listen(lifecycle);
try {
  const initialStatus = await server.get('/status');
  deepStrictEqual(JSON.parse(initialStatus.body), status, 'container-http-1 #1');
  strictEqual(initialStatus.headers['cache-control'], 'no-store', 'container-http-1 #17');
  strictEqual((await server.get('/status', {}, 'HEAD')).status, 404, 'container-http-2 #33');
  const unavailable = await server.get('/polyfills.js');
  strictEqual(unavailable.status, 503, 'container-http-1 #2');
  strictEqual(unavailable.headers['cache-control'], 'no-store', 'container-http-1 #3');
  strictEqual(requests.length, 0, 'container-http-1 #4');

  Object.assign(status, { state: 'error', errorCode: 'manifest_invalid' });
  deepStrictEqual(JSON.parse((await server.get('/status')).body), status, 'container-http-1 #5');
  strictEqual((await server.get('/polyfills.js')).status, 503, 'container-http-1 #6');

  Object.assign(status, { state: 'ready', baselineReady: true, fullyWarmed: false });
  delete status.errorCode;
  deepStrictEqual(JSON.parse((await server.get('/status')).body), status, 'container-http-1 #7');
  const script = await server.get('/polyfills.js', { 'user-agent': 'fixture', 'accept-encoding': 'gzip' });
  strictEqual(script.status, 200, 'container-http-2 #1');
  deepStrictEqual(script.body, Buffer.from([0x1F, 0x8B, 0x08]), 'container-http-2 #2');
  strictEqual(script.headers['content-encoding'], 'gzip', 'container-http-2 #3');
  strictEqual(script.headers.etag, '"fixture-gzip"', 'container-http-2 #4');
  strictEqual(script.headers['cache-control'], 'private, no-cache', 'container-http-2 #5');
  strictEqual(script.headers.vary, 'user-agent, accept-encoding', 'container-http-2 #6');
  strictEqual(requests[0].headers['user-agent'], 'fixture', 'container-http-2 #7');
  const cached = await server.get('/polyfills.js', { 'if-none-match': script.headers.etag });
  strictEqual(cached.status, 304, 'container-http-2 #8');
  strictEqual(cached.body.length, 0, 'container-http-2 #9');
  strictEqual((await server.get('/missing')).status, 404, 'container-http-2 #10');
  strictEqual((await server.get('/polyfills.js', {}, 'HEAD')).status, 404, 'container-http-2 #11');
  strictEqual((await server.get('/status', {}, 'POST')).status, 404, 'container-http-2 #34');
  strictEqual((await server.get('/polyfills.js', {}, 'POST')).status, 404, 'container-http-2 #35');
  await checkUnsupportedPost(server.app, '/status');
  await checkUnsupportedPost(server.app, '/polyfills.js');
  strictEqual(requests.length, 2, 'container-http-2 #12');
  Object.assign(status, { state: 'ready', fullyWarmed: true });
  deepStrictEqual(JSON.parse((await server.get('/status')).body), status, 'container-http-1 #8');
  Object.assign(status, { state: 'error', fullyWarmed: false, errorCode: 'bundle_build_failed' });
  deepStrictEqual(JSON.parse((await server.get('/status')).body), status, 'container-http-1 #9');
  strictEqual((await server.get('/polyfills.js')).status, 200, 'container-lifecycle-2: keep serving scripts after a bucket failure');
} finally {
  await server.app.close();
}

const releaseBuildStarted = Promise.withResolvers();
const releaseBaseline = Promise.withResolvers();
const release = createLifecycle({
  load: () => [],
  createService: () => ({
    start() {
      releaseBuildStarted.resolve();
      return { ready: releaseBaseline.promise, warmed: Promise.resolve({ failed: [] }) };
    },
    serveScript(rawRequest, response) { response.end('release'); },
  }),
  log() { /* no build failures expected */ },
});
const versioned = createServer({
  fastify: fastify({ logger: false, bodyLimit: 3 }),
  releases: { status: () => ({ state: 'ready' }), get: id => id === 'release-1' ? release : undefined },
});
const releasePreparation = release.start();
try {
  await releaseBuildStarted.promise;
  await checkUnsupportedPost(versioned, '/polyfills/release-1.js');
  const pending = await versioned.inject({ url: '/polyfills/release-1.js' });
  strictEqual(pending.statusCode, 503, 'container-http-1 #15: release building its baseline');
  strictEqual(pending.headers['cache-control'], 'no-store', 'container-http-1 #16');
  releaseBaseline.resolve();
  await releasePreparation;
  for (const [path, code] of [['/status', 200], ['/status/release-1', 200], ['/status/missing', 404]]) {
    const response = await versioned.inject({ url: path });
    strictEqual(response.statusCode, code, `${ code === 404 ? 'container-releases-4' : 'container-http-2' }: GET ${ path }`);
    strictEqual(response.headers['cache-control'], 'no-store', `${ code === 404 ? 'container-releases-4' : 'container-http-1' }: do not cache ${ path }`);
  }
  strictEqual((await versioned.inject({ url: '/polyfills/release-1.js' })).statusCode, 200, 'container-http-2 #38');
  for (const path of ['/status', '/status/release-1', '/polyfills/release-1.js']) {
    strictEqual((await versioned.inject({ url: path, method: 'HEAD' })).statusCode, 404, `container-http-2 #37: HEAD ${ path }`);
  }
} finally {
  releaseBaseline.resolve();
  await versioned.close();
}

const failed = await listen({
  status: () => ({ state: 'ready', baselineReady: true, fullyWarmed: false }),
  serveScript(rawRequest, response) { response.setHeader('etag', '"partial"'); throw new Error('disk failed'); },
});
failed.app.log.error = error => logs.push(error);
try {
  const response = await failed.get('/polyfills.js');
  strictEqual(response.status, 500, 'container-http-3 #1');
  strictEqual(response.headers['cache-control'], 'no-store', 'container-http-3 #2');
  strictEqual(response.headers.etag, undefined, 'container-http-3 #3');
  strictEqual(logs.length, 1, 'container-http-3 #4');
  strictEqual(logs[0].message, 'disk failed', 'container-http-3 #5');
  strictEqual((await failed.get('/status')).status, 200, 'container-http-3 #6');
} finally {
  await failed.app.close();
}

const partial = await listen({
  status: () => ({ state: 'ready', baselineReady: true, fullyWarmed: false }),
  serveScript(rawRequest, response) {
    response.write('incomplete');
    throw new Error('stream failed');
  },
});
partial.app.log.error = error => logs.push(error);
try {
  await new Promise((resolve, reject) => {
    const client = request({ host: '127.0.0.1', agent: false, port: partial.app.server.address().port, path: '/polyfills.js' }, response => {
      response.on('aborted', resolve);
      response.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
      response.on('end', () => reject(new Error('partial response completed')));
      response.resume();
    });
    client.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
    client.setTimeout(3000, () => client.destroy(new Error('response did not finish')));
    client.end();
  });
  strictEqual(logs.at(-1).message, 'stream failed', 'container-http-3 #7');
  strictEqual((await partial.get('/status')).status, 200, 'container-http-3 #8');
} finally {
  await partial.app.close();
}

let firstResponse;
const pipeline = await listen({
  serveScript(rawRequest, response) {
    if (!firstResponse) {
      response.setHeader('Content-Length', '5');
      firstResponse = response;
      return;
    }
    response.setHeader('Transfer-Encoding', 'chunked');
    response.write('partial');
    setImmediate(() => firstResponse.end('first'));
    throw new Error('failed behind the first response');
  },
});
const pipelineErrors = [];
pipeline.app.log.error = error => pipelineErrors.push(error.message);
const pipelined = connect(pipeline.app.server.address().port, '127.0.0.1');
try {
  const closed = once(pipelined, 'close', { signal: AbortSignal.timeout(5000) });
  let received = '';
  pipelined.setEncoding('utf8').on('data', chunk => { received += chunk; });
  pipelined.write('GET /polyfills.js HTTP/1.1\r\nHost: localhost\r\n\r\n'.repeat(2));
  await closed;
  const [first, second = ''] = received.split(/(?=HTTP\/1\.1 )/, 2);
  ok(first.startsWith('HTTP/1.1 200 '), 'container-http-3: the first request succeeds');
  ok(first.endsWith('\r\n\r\nfirst'), 'container-http-3: finish the first response before closing a broken pipeline');
  ok(!second.includes('\r\n0\r\n\r\n'), 'container-http-3: never finish a truncated chunked response');
  deepStrictEqual(pipelineErrors, ['failed behind the first response'], 'container-http-3: report the failed response once');
} finally {
  pipelined.destroy();
  await pipeline.app.close();
}

for (const sent of [false, true]) {
  const originalStderrWrite = process.stderr.write;
  const fallback = [];
  const brokenLogger = await listen({
    status: () => ({ state: 'ready', baselineReady: true, fullyWarmed: false }),
    serveScript(rawRequest, response) {
      if (sent) response.write('incomplete');
      throw new Error('script failed');
    },
  });
  brokenLogger.app.log.error = () => { throw new Error('logger failed'); };
  process.stderr.write = message => {
    fallback.push(message);
    return true;
  };
  try {
    if (sent) {
      await new Promise((resolve, reject) => {
        const client = request({ host: '127.0.0.1', agent: false, port: brokenLogger.app.server.address().port, path: '/polyfills.js' }, response => {
          response.on('aborted', resolve);
          response.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
          response.on('end', () => reject(new Error('partial response completed')));
          response.resume();
        });
        client.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
        client.setTimeout(2000, () => client.destroy(new Error('response did not finish')));
        client.end();
      });
    } else {
      const response = await brokenLogger.get('/polyfills.js');
      strictEqual(response.status, 500, 'container-http-3 #9');
      strictEqual(response.headers['cache-control'], 'no-store', 'container-http-3 #10');
    }
    strictEqual((await brokenLogger.get('/status')).status, 200, 'container-http-3 #11');
    ok(fallback.some(message => message.includes('script failed')), 'container-http-3 #12');
    ok(fallback.some(message => message.includes('logger failed')), 'container-http-3 #13');
  } finally {
    process.stderr.write = originalStderrWrite;
    await brokenLogger.app.close();
  }
}

const router = fastify();
router.get('/assets/:prefix/:script', req => req.params.prefix);
try {
  for (const route of ['/assets/100% JS/', '/assets/100%25%20JS']) {
    const service = createService({ scope: [], route });
    for (const url of [service.scriptUrl, service.srcFor({})]) {
      const response = await router.inject({ url });
      strictEqual(response.statusCode, 200, `serve-5: route ${ url }`);
      strictEqual(response.body, '100% JS', 'serve-5: decode the prefix exactly once');
    }
  }
} finally {
  await router.close();
}

const directory = await mkdtemp(join(tmpdir(), 'core-js-container-http-'));
const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/92.0.0.0 Safari/537.36';
const headers = { 'user-agent': chrome, 'accept-encoding': 'gzip' };
let runtime;
const real = createLifecycle({
  load: () => ['es.array.at', 'es.object.group-by'],
  createService(scope) {
    runtime = createRuntime({
      scope,
      delivery: 'fixed',
      route: '/',
      ignoreBrowserslistConfig: true,
      directory,
      targets: ['chrome 92', 'ie 11'],
      compression: { identity: true, gzip: true, br: false },
    });
    return runtime.service;
  },
  log(error, detail) { throw new Error(`${ error }: ${ detail }`); },
});
let live;
try {
  live = await listen(real);
  strictEqual((await live.get('/polyfills.js')).status, 503, 'container-http-1 #11');
  const initial = await live.get('/status');
  strictEqual(JSON.parse(initial.body).state, 'started', 'container-http-1 #12');
  await real.prepareBaseline();
  const { service, bundles } = runtime;
  const chosen = service.chooseBundle(headers);
  notStrictEqual(chosen, service.plan.baseline.bundleId, 'container-http-2 #25');
  strictEqual(JSON.parse((await live.get('/status')).body).fullyWarmed, false, 'container-http-1 #13');
  const script = await live.get('/polyfills.js', headers);
  strictEqual(script.status, 200, 'container-http-2 #13');
  strictEqual(script.headers['cache-control'], 'private, no-cache, no-transform', 'container-http-2 #14');
  deepStrictEqual(script.headers.vary.toLowerCase().split(/, */).sort(), ['accept-encoding', 'user-agent'], 'container-http-2 #15');
  strictEqual(script.headers['content-encoding'], 'gzip', 'container-http-2 #16');
  strictEqual(script.body[0], 0x1F, 'container-http-2 #17');
  ok(script.headers.etag, 'container-http-2 #18');
  strictEqual(Buffer.compare(script.body, await service.bundles.get(service.plan.baseline.bundleId, 'gzip')), 0, 'container-http-2 #31');
  const cached = await live.get('/polyfills.js', { ...headers, 'if-none-match': script.headers.etag });
  strictEqual(cached.status, 304, 'container-http-2 #19');
  strictEqual(cached.body.length, 0, 'container-http-2 #20');
  const identity = await live.get('/polyfills.js', { ...headers, 'accept-encoding': 'identity' });
  strictEqual(identity.status, 200, 'container-http-2 #21');
  ok(identity.headers.etag, 'container-http-2: the fallback has an identity ETag');
  deepStrictEqual(identity.body, await decompress(script.body), 'container-http-2: fallback representations agree');
  notStrictEqual(identity.headers.etag, script.headers.etag, 'container-http-2 #22');
  const context = createContext();
  runInContext('delete Array.prototype.at; delete Object.groupBy;', context);
  runInContext(identity.body.toString(), context);
  strictEqual(runInContext('[1, 2].at?.(-1)', context), 2, 'container-http-2 #23: the baseline supplies Array.prototype.at');
  strictEqual(runInContext('Object.groupBy?.([2], String)[2][0]', context), 2, 'container-http-2: the baseline supplies Object.groupBy');
  await real.start();
  const warm = await live.get('/polyfills.js', { ...headers, 'if-none-match': script.headers.etag });
  strictEqual(warm.status, 200, 'container-http-2 #26');
  notStrictEqual(warm.headers.etag, script.headers.etag, 'container-http-2 #27');
  strictEqual(Buffer.compare(warm.body, await service.bundles.get(chosen, 'gzip')), 0, 'container-http-2 #32');
  const warmIdentity = await live.get('/polyfills.js', { ...headers, 'accept-encoding': 'identity' });
  strictEqual(warmIdentity.status, 200, 'container-http-2: serve the warmed identity');
  ok(warmIdentity.headers.etag, 'container-http-2: the selected bundle has an identity ETag');
  deepStrictEqual(warmIdentity.body, await decompress(warm.body), 'container-http-2 #28');
  notStrictEqual(warmIdentity.headers.etag, identity.headers.etag, 'container-http-2: replace the fallback validator');
  // Snapshot both bodies before a faulty public read can overwrite the HTTP client's buffer pool.
  const representations = [
    ['identity', Uint8Array.from(warmIdentity.body), warmIdentity.headers.etag],
    ['gzip', Uint8Array.from(warm.body), warm.headers.etag],
  ];
  for (const [encoding, expectedBytes, expectedETag] of representations) {
    const publicBytes = await service.bundles.get(chosen, encoding);
    new Uint8Array(publicBytes.buffer).fill(0);
    const afterEdit = await live.get('/polyfills.js', { ...headers, 'accept-encoding': encoding });
    strictEqual(Buffer.compare(afterEdit.body, expectedBytes), 0, `bundles-5 #3: ${ encoding }`);
    strictEqual(afterEdit.headers.etag, expectedETag, `bundles-5 #4: ${ encoding }`);
  }
  strictEqual(JSON.parse((await live.get('/status')).body).fullyWarmed, true, 'container-http-1 #14');
  const nextService = createService({
    scope: ['es.array.at', 'es.object.group-by', 'es.promise.all'],
    delivery: 'fixed',
    route: '/',
    ignoreBrowserslistConfig: true,
    directory,
    targets: ['chrome 92', 'ie 11'],
    compression: { identity: true, gzip: true, br: false },
  });
  await nextService.start().warmed;
  const replacement = await listen({ status: () => ({ state: 'ready', baselineReady: true, fullyWarmed: true }), serveScript: nextService.serveScript });
  try {
    const switched = await replacement.get('/polyfills.js', { ...headers, 'if-none-match': warm.headers.etag });
    strictEqual(switched.status, 200, 'container-http-2 #29');
    notStrictEqual(switched.headers.etag, warm.headers.etag, 'container-http-2 #30');
  } finally {
    await replacement.app.close();
  }
  // Rebuilding the same manifest and versions can replace the bytes under the same bundle ID.
  const updatedScript = 'var updated = true;';
  await bundles.put(chosen, { modules: await service.bundles.modules(chosen), script: updatedScript });
  const updated = await live.get('/polyfills.js', { ...headers, 'if-none-match': warm.headers.etag });
  strictEqual(updated.status, 200, 'serve-3 #10');
  notStrictEqual(updated.headers.etag, warm.headers.etag, 'serve-3 #11');
  strictEqual((await decompress(updated.body)).toString(), updatedScript, 'serve-3 #12');
  const revalidated = await live.get('/polyfills.js', { ...headers, 'if-none-match': updated.headers.etag });
  strictEqual(revalidated.status, 304, 'serve-3 #13');
  strictEqual((await live.get('/missing')).status, 404, 'container-http-2 #24');
} finally {
  try {
    await live?.app.close();
  } catch (error) {
    console.warn(error);
  }
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}
