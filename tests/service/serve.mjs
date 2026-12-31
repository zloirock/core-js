import { deepStrictEqual, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer, request as httpRequest } from 'node:http';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';
import { gzip as compress } from 'node:zlib';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import createRuntime from '../../packages/core-js-service/service.js';
import { HEADER_LIMIT } from '../../packages/core-js-service/config.js';
import createGetBundle from '../../packages/core-js-service/internals/application/get-bundle.js';
import createServe, { createServeScript, negotiate } from '../../packages/core-js-service/internals/ui/serve.js';
import { cacheEntries, generationFolder, generationName } from './cache-fixtures.mjs';
import { IE } from './user-agent-fixtures.mjs';
import corpus from './user-agents.json' with { type: 'json' };

const { cp, mkdir, mkdtemp, readdir, rm, utimes, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const STORED = ['identity', 'gzip'];
const WITH_BROTLI = ['identity', 'gzip', 'br'];

strictEqual(negotiate('gzip;q=0', STORED), 'identity', 'serve-2 #19');
strictEqual(negotiate('gzip, deflate', STORED), 'gzip', 'serve-2 #20');
strictEqual(negotiate('br;q=0.5, gzip;q=0.9', WITH_BROTLI), 'gzip', 'serve-2 #21');
strictEqual(negotiate('br, gzip', WITH_BROTLI), 'br', 'serve-2 #22');
strictEqual(negotiate('br, gzip', STORED), 'gzip', 'serve-2 #23');
strictEqual(negotiate(undefined, WITH_BROTLI), 'gzip', 'serve-2 #24');
strictEqual(negotiate('identity', STORED), 'identity', 'serve-2 #25');
strictEqual(negotiate('gzip;q=0, *', STORED), 'identity', 'serve-2: a wildcard cannot undo a refusal');
strictEqual(negotiate('', ['gzip', 'br']), null, 'serve-2: an empty field requires identity');
strictEqual(negotiate('*', STORED), 'gzip', 'serve-2 #26');
strictEqual(negotiate('*;q=0', STORED), null, 'serve-2 #27');
strictEqual(negotiate('gzip;q=0, identity;q=0', STORED), null, 'serve-2 #28');

// Truncating a header could drop a refusal at the end of the list.
strictEqual(negotiate(`${ 'z'.repeat(2000) }, gzip`, STORED), 'identity', 'serve-2 #1');
strictEqual(negotiate(`${ Array.from({ length: 40 }, (unused, index) => `x${ index }`).join(', ') }, gzip`, STORED), 'gzip', 'serve-2 #2');
strictEqual(negotiate(`${ 'z'.repeat(2000) }, gzip`, ['gzip']), 'gzip', 'serve-2 #6');
strictEqual(negotiate(`${ 'z'.repeat(2000) }, gzip`, ['br', 'gzip']), 'br', 'serve-2 #7');
const encodingAtLimit = ['gzip', 'x'.repeat(HEADER_LIMIT - 'gzip, '.length)];
strictEqual(negotiate(encodingAtLimit, WITH_BROTLI), 'gzip', 'serve-2 #8');
strictEqual(negotiate([...encodingAtLimit, ''], WITH_BROTLI), 'identity', 'serve-2 #9');
strictEqual(negotiate([], STORED), 'gzip', 'serve-2 #10');
strictEqual(negotiate([''], STORED), 'identity', 'serve-2 #17');

const IDENTITY = Buffer.from('!function () {}();');
const GZIP = await promisify(compress)(IDENTITY);

function store(ready) {
  return async bundleId => {
    const representations = new Map();
    for (const encoding of STORED) {
      if (ready.has(`${ bundleId } ${ encoding }`)) {
        representations.set(encoding, { bytes: Buffer.from(encoding === 'gzip' ? GZIP : IDENTITY), digest: 'fixture' });
      }
    }
    return representations.size ? representations : null;
  };
}

const plannedIds = new Set(['base', 'warm', 'cold']);

function handler({ ready = ['base identity', 'base gzip', 'warm identity', 'warm gzip'] } = {}) {
  const reported = [];
  const serve = createServe({
    getBundle: createGetBundle(plannedIds, store(new Set(ready))),
    encodings: STORED,
    baselineId: 'base',
    warn(condition) { reported.push(condition); return true; },
  });

  return { serve, reported };
}

function answer(headers = {}, initialResponseHeaders = {}) {
  const response = { statusCode: 0, headers: { ...initialResponseHeaders }, body: undefined };

  response.removeHeader = name => { delete response.headers[name]; };
  response.getHeader = name => response.headers[name];
  response.setHeader = (name, value) => {
    strictEqual(response.ended, undefined, 'serve-1: write headers before ending the response');
    response.headers[name] = value;
  };
  response.end = body => {
    strictEqual(response.ended, undefined, 'serve-1: end the response once');
    response.ended = true;
    response.body = body;
  };

  return { request: { headers }, response };
}

async function checkBrowserScripts(userAgent, targets, scope, setup, check) {
  const service = createService({ targets, scope });
  await service.start().warmed;
  const headers = { 'user-agent': userAgent, 'accept-encoding': 'identity' };
  const id = service.chooseBundle(headers);
  for (const serve of [service.serveScript, service.serve]) {
    const { request, response } = answer(headers);
    await serve(request, response, id);
    strictEqual(response.statusCode, 200, 'serve-1: return a script to the recognized browser');
    strictEqual(runInNewContext(`${ setup }\n${ new TextDecoder().decode(response.body) }\n${ check }`), true, `serve-1: run the selected polyfills for ${ userAgent }`);
  }
}

await checkBrowserScripts(
  'Mozilla/5.0 (Unknown; FreeBSD) AppleWebKit/602.1 (KHTML, like Gecko) Qt/5.15.8 Version/10.0 Safari/602.1',
  { safari: '9.1' },
  ['es.typed-array.includes', 'web.dom-collections.for-each'],
  'delete Object.getPrototypeOf(Uint8Array.prototype).includes; function NodeList() {}',
  'new Uint8Array([1]).includes(1) && typeof NodeList.prototype.forEach == "function"',
);

await checkBrowserScripts(
  corpus.find(row => row.browser === 'Iridium on Linux').userAgent,
  { chrome: '70' },
  ['es.array.at', 'es.object.group-by', 'es.promise.with-resolvers'],
  'delete Array.prototype.at; delete Object.groupBy; delete Promise.withResolvers;',
  'Object.groupBy([1, 3], n => n % 2)[1].at(-1) === 3 && Promise.withResolvers().promise instanceof Promise',
);

for (const [token, ios, moduleName, method] of [
  ['FxiOS/155.0', '15', 'es.promise.with-resolvers', 'Promise.withResolvers'],
  ['FxiOS/20.0', '11.4', 'es.object.from-entries', 'Object.fromEntries'],
]) {
  const { userAgent } = corpus.find(row => row.userAgent.includes(token));
  await checkBrowserScripts(userAgent.toLowerCase(), { ios }, [moduleName], `delete ${ method };`, `typeof ${ method } == "function"`);
}

for (const wrap of [targets => targets, browsers => ({ browsers })]) {
  let reads = 0;
  const scope = ['es.array.at'];
  const compression = new class {
    gzip = true;
    get identity() { reads++; return true; }
  }();
  const left = createService({ scope, targets: wrap({ ie: 11, ie_mob: '11.0', chrome: 100 }), compression });
  const right = await createServiceWithPlanner({
    scope,
    targets: wrap({ chrome: 100, ie_mob: '11.0', ie: 11 }),
    compression: { gzip: true, identity: true },
  }, createBuildPlan);
  strictEqual(reads, 1, 'configure-4: snapshot the inherited encoding once');
  deepStrictEqual(left.plan, right.plan, 'buckets-4: alias order has no effect on the plan');
  await Promise.all([left.start().warmed, right.start().warmed]);
  const headers = { 'user-agent': IE, 'accept-encoding': 'identity' };
  const responses = [];
  for (const [source, replica] of [[left, right], [right, left]]) {
    const { request, response } = answer(headers);
    await replica.serve(request, response, source.chooseBundle(headers));
    strictEqual(response.statusCode, 200, 'serve-1: a URL from the other replica');
    ok(response.headers.etag);
    ok(response.body.length);
    responses.push([response.headers.etag, response.body]);
    const refused = answer({ 'accept-encoding': 'br, identity;q=0' });
    await replica.serveScript(refused.request, refused.response);
    strictEqual(refused.response.statusCode, 406);
  }
  deepStrictEqual(responses[0], responses[1]);
}

function varyFields(response) {
  return response.headers.vary.toLowerCase().split(',').map(field => field.trim()).sort();
}

const { serve, reported } = handler();

const ok200 = answer({ 'accept-encoding': 'gzip' });

await serve(ok200.request, ok200.response, 'warm');

strictEqual(ok200.response.statusCode, 200, 'a ready bundle returns HTTP 200');
strictEqual(Buffer.compare(ok200.response.body, GZIP), 0, 'the response contains the selected bytes');
strictEqual(ok200.response.headers['cache-control'], 'public, max-age=31536000, immutable, no-transform', 'serve-1 #1');
strictEqual(ok200.response.headers['content-type'], 'text/javascript; charset=utf-8', 'script responses use a JavaScript content type');
strictEqual(ok200.response.headers['x-content-type-options'], 'nosniff', 'script responses disable MIME sniffing');
deepStrictEqual(varyFields(ok200.response), ['accept-encoding'], 'serve-1 #25');
strictEqual(ok200.response.headers['content-encoding'], 'gzip', 'serve-2 #29');
strictEqual(ok200.response.headers['content-length'], GZIP.length, 'Content-Length matches the response bytes');
strictEqual(ok200.response.headers.etag, '"warm-gzip-fixture"', 'serve-1 #26');

const inheritedHeaders = { 'transfer-encoding': 'chunked', trailer: 'X-Check', 'content-type': 'text/plain', 'content-encoding': 'gzip', 'content-length': 42, etag: '"old"' };
const raw = answer({ 'accept-encoding': 'gzip;q=0' }, inheritedHeaders);

await serve(raw.request, raw.response, 'warm');
strictEqual(Buffer.compare(raw.response.body, IDENTITY), 0, 'serve-2 #34');
strictEqual(raw.response.headers.etag, '"warm-identity-fixture"', 'serve-1 #27');
strictEqual(raw.response.headers['content-encoding'], undefined, 'serve-2 #30');

for (const name of ['transfer-encoding', 'trailer']) {
  strictEqual(raw.response.headers[name], undefined, `serve-1: drop inherited ${ name } on 200`);
}

const revalidated = answer({ 'accept-encoding': 'gzip', 'if-none-match': ok200.response.headers.etag }, inheritedHeaders);

await serve(revalidated.request, revalidated.response, 'warm');
strictEqual(revalidated.response.statusCode, 304, 'serve-1 #28');
strictEqual(revalidated.response.headers['cache-control'], ok200.response.headers['cache-control'], 'serve-1 #40');
strictEqual(revalidated.response.body, undefined, 'serve-1 #29');

for (const name of ['content-type', 'content-length', 'content-encoding', 'transfer-encoding', 'trailer']) {
  strictEqual(revalidated.response.headers[name], undefined, `serve-1: drop inherited ${ name } on 304`);
}
const missingHead = answer({}, inheritedHeaders);
await serve({ ...missingHead.request, method: 'HEAD' }, missingHead.response, 'missingHead');
strictEqual(missingHead.response.statusCode, 404, 'serve-1: HEAD reports the missing ID');
strictEqual(missingHead.response.ended, true, 'serve-1: finish the HEAD response');
strictEqual(missingHead.response.body, undefined, 'serve-1: no HEAD error body');
strictEqual(missingHead.response.headers['content-length'], 0, 'serve-1: an empty HEAD error has no payload');
for (const name of ['content-type', 'content-encoding', 'etag', 'transfer-encoding', 'trailer']) {
  strictEqual(missingHead.response.headers[name], undefined, `serve-1: drop inherited ${ name } on errors`);
}

const stale = answer({ 'accept-encoding': 'gzip', 'if-none-match': raw.response.headers.etag });

await serve(stale.request, stale.response, 'warm');
strictEqual(stale.response.statusCode, 200, 'serve-1 #30');
strictEqual(stale.response.headers['content-encoding'], 'gzip', 'serve-2 #33');
strictEqual(Buffer.compare(stale.response.body, GZIP), 0, 'serve-1 #33: a stale validator returns the current representation');

const flood = answer({
  'accept-encoding': 'gzip',
  'if-none-match': Array(500).fill(ok200.response.headers.etag).join(','),
});

await serve(flood.request, flood.response, 'warm');
strictEqual(flood.response.statusCode, 200, 'serve-2 #3');
const short = answer({ 'accept-encoding': 'gzip', 'if-none-match': `"other", ${ ok200.response.headers.etag }` });

await serve(short.request, short.response, 'warm');
strictEqual(short.response.statusCode, 304, 'serve-2 #4');

const unknown = answer({}, { 'cache-control': 'public, max-age=600' });

await serve(unknown.request, unknown.response, 'whatever-was-sent');
strictEqual(unknown.response.statusCode, 404, 'serve-2 #5');
strictEqual(unknown.response.headers['cache-control'], 'private, no-store', 'serve-2 #40');

// Cached HTML can still reference a bundle outside the current plan.
const previous = handler({ ready: ['left-behind gzip'] });
const outlived = answer();

await previous.serve(outlived.request, outlived.response, 'left-behind');
strictEqual(outlived.response.statusCode, 200, 'get-bundle-1 #6');
strictEqual(outlived.response.headers.etag, '"left-behind-gzip-fixture"', 'get-bundle-1 #7');

const retained = {
  serve: createServe({
    getBundle: createGetBundle(plannedIds, async (bundleId, isCurrentGenerationRequired) => isCurrentGenerationRequired
      ? null
      : new Map([['gzip', { bytes: Buffer.from(GZIP), digest: 'fixture' }]])),
    encodings: STORED,
    baselineId: 'base',
    warn() { return true; },
  }),
};
const outdated = answer();

await retained.serve(outdated.request, outdated.response, 'warm');
strictEqual(outdated.response.statusCode, 302, 'get-bundle-1 #8');
strictEqual(outdated.response.headers.location, 'base.js', 'get-bundle-1 #9');

const inherited = answer();

await retained.serve(inherited.request, inherited.response, 'left-behind');
strictEqual(inherited.response.statusCode, 200, 'get-bundle-1 #10');

// Serving baseline bytes here could cache them under the immutable bucket URL for a year.
const cold = answer();

await serve(cold.request, cold.response, 'cold');
strictEqual(cold.response.statusCode, 302, 'get-bundle-1 #1');
strictEqual(cold.response.headers.location, 'base.js', 'get-bundle-1 #2');
strictEqual(cold.response.headers['cache-control'], 'private, no-store', 'get-bundle-1 #3');
strictEqual(cold.response.body, undefined, 'get-bundle-1 #4');
strictEqual(cold.response.headers.etag, undefined, 'get-bundle-1 #5');

// A proxy may strip a prefix before forwarding the request.
strictEqual(new URL(cold.response.headers.location, 'https://example.com/site/assets/cold.js').pathname, '/site/assets/base.js', 'serve-5 #21');

const broken = handler({ ready: [] });
const loop = answer();

await broken.serve(loop.request, loop.response, 'base');
strictEqual(loop.response.statusCode, 404, 'serve-2 #31');
strictEqual(loop.response.headers['cache-control'], 'private, no-store', 'serve-2 #41');
deepStrictEqual(broken.reported, ['serve:cold-baseline'], 'a cold baseline emits a warning');

const refused = answer({ 'accept-encoding': '*;q=0' });

await serve(refused.request, refused.response, 'warm');
strictEqual(refused.response.statusCode, 406, 'serve-2 #32');
strictEqual(refused.response.headers['cache-control'], 'private, no-store', 'serve-2 #42');

// Other middleware may already vary the response by origin.
const shared = answer({ 'accept-encoding': 'gzip' }, { vary: 'Origin' });

await serve(shared.request, shared.response, 'warm');
deepStrictEqual(varyFields(shared.response), ['accept-encoding', 'origin'], 'serve-1 #31');

const already = answer({ 'accept-encoding': 'gzip' }, { vary: 'Origin, Accept-Encoding' });

await serve(already.request, already.response, 'warm');
deepStrictEqual(varyFields(already.response), ['accept-encoding', 'origin'], 'serve-1 #32');

ok(reported.length === 0, 'valid requests emit no warning');

function fixed({
  ready = ['base identity', 'base gzip', 'warm identity', 'warm gzip'],
  chosen = 'warm',
  generation = 'g1',
} = {}) {
  const warnings = [];
  const serveScript = createServeScript({
    getBundle: createGetBundle(plannedIds, store(new Set(ready))),
    encodings: STORED,
    baselineId: 'base',
    chooseBundle: () => chosen,
    generation,
    warn(condition) { warnings.push(condition); return true; },
  });

  return {
    serveScript,
    reported: warnings,
    choose(bundleId) { chosen = bundleId; },
  };
}

const script = fixed();
for (const send of [serve, script.serveScript]) {
  const wildcard = answer({}, { vary: '*' });
  await send(wildcard.request, wildcard.response, 'warm');
  strictEqual(wildcard.response.headers.vary, '*', 'serve-1: Vary * covers every request field');
}

await checkInheritedFraming();

async function checkInheritedFraming() {
  const unavailable = fixed({ ready: [] });
  const server = createServer(async (req, res) => {
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Trailer', 'X-Check');
    try {
      if (req.url === '/fixed') await unavailable.serveScript(req, res);
      else await serve(req, res, req.url.slice(1));
    } catch (error) {
      res.destroy(error);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    for (const [id, headers, status] of [
      ['warm', {}, 200],
      ['warm', { 'if-none-match': '*' }, 304],
      ['cold', {}, 302],
      ['missing', {}, 404],
      ['warm', { 'accept-encoding': '*;q=0, identity;q=0' }, 406],
      ['fixed', {}, 503],
    ]) {
      for (const method of status === 304 ? ['GET', 'HEAD', 'POST'] : ['GET', 'HEAD']) {
        const client = httpRequest({ host: '127.0.0.1', port: server.address().port, path: `/${ id }`, method, headers });
        const reply = once(client, 'response');
        client.end();
        const [response] = await reply;
        response.resume();
        await once(response, 'end');
        strictEqual(response.statusCode, method === 'POST' ? 412 : status, `serve-1: ${ method } ${ id } with inherited framing`);
      }
    }
  } finally {
    server.close();
  }
}

const first = answer({ 'accept-encoding': 'gzip', 'user-agent': 'any' });

await script.serveScript(first.request, first.response);
strictEqual(first.response.statusCode, 200, 'serve-4 #1');
strictEqual(Buffer.compare(first.response.body, GZIP), 0, 'serve-4 #2');
strictEqual(first.response.headers['cache-control'], 'private, no-cache, no-transform', 'serve-4 #3');
deepStrictEqual(varyFields(first.response), ['accept-encoding', 'user-agent'], 'serve-4 #4');
strictEqual(first.response.headers['content-type'], 'text/javascript; charset=utf-8', 'serve-4 #5');
strictEqual(first.response.headers['x-content-type-options'], 'nosniff', 'serve-4 #6');
strictEqual(first.response.headers['content-encoding'], 'gzip', 'serve-4 #7');
strictEqual(first.response.headers.etag, '"g1-warm-gzip-fixture"', 'serve-3 #1');

for (const [send, get] of [[serve, ok200], [script.serveScript, first]]) {
  const head = answer(get.request.headers);
  await send({ ...head.request, method: 'HEAD' }, head.response, 'warm');
  strictEqual(head.response.statusCode, get.response.statusCode, 'serve-1 #4');
  deepStrictEqual(head.response.headers, get.response.headers, 'serve-1 #5');
  strictEqual(head.response.body, undefined, 'serve-1 #6');

  const identity = answer({ 'accept-encoding': ['gzip;q=0', 'identity'] });
  await send(identity.request, identity.response, 'warm');
  strictEqual(identity.response.statusCode, 200, 'serve-2 #11');
  strictEqual(identity.response.headers['content-encoding'], undefined, 'serve-2 #12');
  const conditional = answer(Object.freeze({
    'accept-encoding': 'gzip',
    'AcCePt-EnCoDiNg': ['identity'],
    'If-None-Match': ['"other"', `W/${ identity.response.headers.etag }`],
  }));
  await send(conditional.request, conditional.response, 'warm');
  strictEqual(conditional.response.statusCode, 304, 'serve-1 #16');
  strictEqual(conditional.response.headers.etag, identity.response.headers.etag, 'serve-1 #17');
  const refusedList = answer({ 'accept-encoding': ['*;q=0'] });
  await send(refusedList.request, refusedList.response, 'warm');
  strictEqual(refusedList.response.statusCode, 406, 'serve-2 #13');

  for (const [method, validator, status] of [
    ['GET', '*', 304],
    ['HEAD', get.response.headers.etag, 304],
    ['POST', get.response.headers.etag, 412],
    ['PUT', '*', 412],
    ['POST', '"stale"', 200],
    ['GET', ['"other"', `W/${ get.response.headers.etag }`], 304],
    ['POST', ['*'], 412],
    ['GET', [get.response.headers.etag, 'x'.repeat(HEADER_LIMIT)], 200],
  ]) {
    const { request, response } = answer({ ...get.request.headers, 'if-none-match': validator });
    await send({ ...request, method }, response, 'warm');
    strictEqual(response.statusCode, status, 'serve-1 #12');
    if (status === 200) strictEqual(Buffer.compare(response.body, GZIP), 0, 'serve-1 #13');
    else strictEqual(response.body, undefined, 'serve-1 #13');
    strictEqual(response.ended, true, 'serve-1: finish conditional requests');
    if (status === 304) {
      const { etag, vary } = get.response.headers;
      deepStrictEqual(response.headers, { etag, vary, 'cache-control': get.response.headers['cache-control'] }, 'serve-1: revalidate without representation headers');
    } else if (status === 412) {
      strictEqual(response.headers['content-encoding'], undefined, 'serve-1 #14');
      strictEqual(response.headers['cache-control'], 'private, no-store', 'serve-1 #15');
    }
  }
}

const again = answer({ 'accept-encoding': 'gzip', 'if-none-match': '"g1-warm-gzip-fixture"' });

await script.serveScript(again.request, again.response);
strictEqual(again.response.statusCode, 304, 'serve-3 #2');
strictEqual(again.response.body, undefined, 'serve-3 #3');

const next = fixed({ generation: 'g2' });
const redeployed = answer({ 'accept-encoding': 'gzip', 'if-none-match': '"g1-warm-gzip-fixture"' });

await next.serveScript(redeployed.request, redeployed.response);
strictEqual(redeployed.response.statusCode, 200, 'serve-3 #4');
strictEqual(redeployed.response.headers.etag, '"g2-warm-gzip-fixture"', 'serve-3 #5');

const warming = fixed({ chosen: 'cold' });
const early = answer({ 'accept-encoding': 'gzip' });

await warming.serveScript(early.request, early.response);
strictEqual(early.response.statusCode, 200, 'serve-4 #8');
strictEqual(Buffer.compare(early.response.body, GZIP), 0, 'serve-4 #9');
strictEqual(early.response.headers.location, undefined, 'serve-4 #10');
strictEqual(early.response.headers.etag, '"g1-base-gzip-fixture"', 'serve-3 #6');

warming.choose('warm');

const warmed = answer({ 'accept-encoding': 'gzip', 'if-none-match': '"g1-base-gzip-fixture"' });

await warming.serveScript(warmed.request, warmed.response);
strictEqual(warmed.response.statusCode, 200, 'serve-3 #7');
strictEqual(warmed.response.headers.etag, '"g1-warm-gzip-fixture"', 'serve-3 #8');

const missing = fixed({ ready: [], chosen: 'cold' });
const empty = answer({ 'accept-encoding': 'gzip' });

await missing.serveScript(empty.request, empty.response);
strictEqual(empty.response.statusCode, 503, 'serve-4 #11');
strictEqual(empty.response.headers['cache-control'], 'private, no-store', 'serve-4 #12');
strictEqual(empty.response.body, undefined, 'serve-4 #13');
deepStrictEqual(missing.reported, ['serve:cold-baseline'], 'serve-4 #14');

const declined = answer({ 'accept-encoding': '*;q=0' }, { 'cache-control': 'public, max-age=600' });

await script.serveScript(declined.request, declined.response);
strictEqual(declined.response.statusCode, 406, 'serve-4 #15');
strictEqual(declined.response.headers['cache-control'], 'private, no-store', 'serve-4 #20');

const merged = answer({ 'accept-encoding': 'gzip' }, { vary: 'Origin' });

await script.serveScript(merged.request, merged.response);
deepStrictEqual(varyFields(merged.response), ['accept-encoding', 'origin', 'user-agent'], 'serve-4 #16');

ok(script.reported.length === 0, 'serve-4 #17');

const fixedService = createService({ delivery: 'fixed', targets: { ie: '11', chrome: '100' }, scope: ['es.array.at'] });
await fixedService.start().warmed;
const chromeUA = 'Chrome/100.0.0.0';
const chromeBundleId = fixedService.chooseBundle({ 'user-agent': chromeUA });
notStrictEqual(chromeBundleId, fixedService.plan.baseline.bundleId, 'serve-2 #14');
const chrome = answer({ 'accept-encoding': 'identity', 'UsEr-AgEnT': chromeUA });
await fixedService.serveScript(chrome.request, chrome.response);
strictEqual(Buffer.compare(chrome.response.body, await fixedService.bundles.get(chromeBundleId, 'identity')), 0, 'serve-2 #15');
const unwarmed = createService({ targets: { ie: '11', chrome: '100' }, scope: ['es.array.at'] });
const planned = answer({ 'accept-encoding': 'identity' });
await unwarmed.serve(planned.request, planned.response, chromeBundleId);
strictEqual(planned.response.statusCode, 302, 'get-bundle-1 #22: a planned bundle redirects before its warm-up');

for (const [compression, encoding] of [
  [{ br: true, identity: true, gzip: true }, 'gzip'],
  [{ br: true, identity: true }, 'identity'],
  [{ br: true }, 'br'],
]) {
  const service = createService({ scope: ['es.array.at'], targets: { ie: '11' }, compression });
  await service.start().warmed;
  const id = service.plan.baseline.bundleId;
  for (const send of [service.serve, service.serveScript]) {
    const explicit = answer({ 'accept-encoding': 'gzip, br' });
    await send(explicit.request, explicit.response, id);
    strictEqual(explicit.response.headers['content-encoding'], 'br', 'serve-2: explicitly accepted Brotli wins ties');
    const { request, response } = answer({ 'if-none-match': explicit.response.headers.etag });
    await send(request, response, id);
    strictEqual(response.statusCode, encoding === 'br' ? 304 : 200, 'serve-2: validate the selected encoding');
    const fresh = answer();
    await send(fresh.request, fresh.response, id);
    strictEqual(fresh.response.headers['content-encoding'], encoding === 'identity' ? undefined : encoding, 'serve-2: no encoding field');
    strictEqual(Buffer.compare(fresh.response.body, await service.bundles.get(id, encoding)), 0, 'serve-2: send the preferred bytes');
    strictEqual(response.headers.etag, fresh.response.headers.etag, 'serve-2: same representation validator');
  }
}

const iosService = createService({ targets: { ios: '16' }, scope: ['es.promise.with-resolvers'] });
await iosService.start().warmed;
const iosUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1';
const baselineId = iosService.plan.baseline.bundleId;
const modernId = iosService.chooseBundle({ 'user-agent': iosUA, 'accept-encoding': 'zstd' });
notStrictEqual(modernId, baselineId, 'resolver-4: zstd distinguishes the two bundles');
for (const [header, bundleId] of [
  [['gzip', 'zstd;q=0.1'], modernId],
  ['gzip, zstd;q=0, zstd', baselineId],
  ['gzip, *', baselineId],
  ['gzip', baselineId],
]) {
  const { request, response } = answer({ 'user-agent': iosUA, 'accept-encoding': header });
  strictEqual(iosService.identify(request.headers).version, bundleId === modernId ? '26.2' : '15.0', 'resolver-4: iOS version bound');
  strictEqual(iosService.srcFor(request.headers), iosService.urlOf(bundleId), 'resolver-4: HTML and script select the same bundle');
  await iosService.serveScript(request, response);
  strictEqual(response.headers['content-encoding'], 'gzip', 'serve-4: negotiate the stored encoding');
  strictEqual(Buffer.compare(response.body, await iosService.bundles.get(bundleId, 'gzip')), 0, 'resolver-4: only explicit zstd raises the iOS floor');
}

const directory = await mkdtemp(join(tmpdir(), 'core-js-deployments-'));
async function deploy(module, compression, options) {
  const runtime = createRuntime({ directory, targets: { ie: '11' }, scope: [module], compression, ...options });
  deepStrictEqual((await runtime.service.start().warmed).failed, [], `warm-1: deploy ${ module }`);
  return runtime;
}

async function requestBundle(service, id, encoding) {
  const { request, response } = answer({ 'accept-encoding': encoding });
  await service.serve(request, response, id);
  return response;
}

async function checkRetainedGzip(source, nextModule, options) {
  const id = source.plan.baseline.bundleId;
  const expected = await requestBundle(source, id, 'gzip, identity;q=0');
  strictEqual(expected.statusCode, 200, 'bundles-4: the original URL works before deployment');
  strictEqual(expected.headers['content-encoding'], 'gzip', 'serve-2: the reference is compressed');
  ok(expected.headers.etag, 'serve-1: the reference has an ETag');

  for (const step of ['deploy', 'restart']) {
    const { service } = await deploy(nextModule, undefined, options);
    const actual = await requestBundle(service, id, 'gzip, identity;q=0');
    const message = `bundles-4: ${ step } preserves the gzip response for ${ id }`;
    strictEqual(actual.statusCode, 200, message);
    strictEqual(actual.headers['content-encoding'], 'gzip', message);
    strictEqual(actual.headers.etag, expected.headers.etag, message);
    strictEqual(Buffer.compare(actual.body, expected.body), 0, message);
  }
}

async function checkFailedRollback() {
  const options = { directory: join(directory, 'failed-rollback'), targets: { ie: '11', chrome: '100' }, retain: 1 };
  const rollback = { ...options, scope: ['es.array.at', 'es.object.group-by'] };
  const old = createService(rollback);
  deepStrictEqual((await old.start().warmed).failed, [], 'warm-1: the rollback target was fully built');
  const { service: lastSuccessful } = await deploy('es.promise.any', undefined, options);
  const { generation, baseline, buckets } = old.plan;
  const bucket = buckets.find(item => item.bundleId !== baseline.bundleId && item.modules.length);
  const folder = generationFolder(join(options.directory, 'core-js-service'), generation);
  // Keep every filename present so a missing file cannot mask a failed rebuild.
  await writeFile(join(folder, `${ bucket.bundleId }.js`), 'damaged');
  const { service, bundles } = createRuntime({ ...rollback, warn() { /* expected rebuild failure */ } });
  bundles.put = async () => { throw new Error('fixture compression failed'); };
  deepStrictEqual((await service.start().warmed).failed, [bucket.bundleId], 'warm-1: the damaged bucket failed to rebuild');
  await checkRetainedGzip(lastSuccessful, 'es.string.replace-all', options);
}

async function checkRetainedGzipPriority() {
  const options = { directory: join(directory, 'gzip-priority'), targets: { ie: '11' }, retain: 2 };
  const compression = { gzip: { level: 0 } };
  const { service: original } = await deploy('es.array.at', compression, options);
  const { service: recompressed } = await deploy('es.array.at', { gzip: { level: 9 } }, options);
  const id = original.plan.baseline.bundleId;
  strictEqual(recompressed.plan.baseline.bundleId, id, 'bundles-4: both deployments serve the same URL');
  const reference = await requestBundle(original, id, 'gzip');
  const alternate = await requestBundle(recompressed, id, 'gzip');
  strictEqual(alternate.statusCode, 200, 'serve-1: the alternate gzip is available');
  notStrictEqual(reference.headers.etag, alternate.headers.etag, 'serve-1: the gzip representations differ');

  // Only the confirmation window keeps these copies. The newer activation has the older confirmation.
  for (const module of ['es.array.at', 'es.promise.any', 'es.string.replace-all']) {
    const service = createService({ ...options, scope: [module], compression });
    await service.start({ signal: AbortSignal.abort() }).warmed;
  }
  await checkRetainedGzip(original, 'es.object.group-by', options);
}

async function checkCancelledRollback() {
  const options = { directory: join(directory, 'cancelled-rollback'), targets: { ie: '11', chrome: '100' }, retain: 1 };
  const rollback = { ...options, scope: ['es.promise.any'] };
  const old = createService(rollback);
  await old.start().warmed;
  const lastSuccessful = createService({ ...options, scope: ['es.array.at', 'es.object.group-by'] });
  await lastSuccessful.start().warmed;
  const { baseline, buckets } = lastSuccessful.plan;
  const bucket = buckets.find(item => item.bundleId !== baseline.bundleId);

  const cancelled = createService(rollback).start({ signal: AbortSignal.abort() });
  strictEqual(await cancelled.ready, false, 'bundles-4: the cancelled rollback reused its baseline');
  await cancelled.warmed;

  for (const step of ['deploy', 'restart']) {
    const { service } = await deploy('es.string.replace-all', undefined, options);
    const recent = await requestBundle(service, old.plan.baseline.bundleId, 'identity');
    strictEqual(recent.statusCode, 200, `bundles-4: ${ step } keeps the most recent baseline`);
    for (const { bundleId } of [baseline, bucket]) {
      for (const encoding of ['identity', 'gzip, identity;q=0']) {
        const expected = await requestBundle(lastSuccessful, bundleId, encoding);
        const actual = await requestBundle(service, bundleId, encoding);
        const message = `bundles-4: ${ step } keeps ${ bundleId } in ${ encoding }`;
        strictEqual(actual.statusCode, 200, message);
        strictEqual(actual.headers.etag, expected.headers.etag, message);
        strictEqual(Buffer.compare(actual.body, expected.body), 0, message);
      }
    }
  }

  await createService(rollback).start().warmed;
  const { service } = await deploy('es.string.replace-all', undefined, options);
  const expired = await requestBundle(service, baseline.bundleId, 'identity');
  strictEqual(expired.statusCode, 404, 'bundles-4: a successful rollback advances both times');
}

try {
  await checkCancelledRollback();
  await checkFailedRollback();
  await checkRetainedGzipPriority();
  const { service: a, bundles: firstStore } = await deploy('es.array.at');
  const unplannedId = '0123456789abcdef';
  const unplannedScript = 'console.log(1);';
  await firstStore.put(unplannedId, { modules: [], script: unplannedScript });
  const gzipFile = join(generationFolder(join(directory, 'core-js-service'), a.plan.generation), `${ unplannedId }.js.gz`);
  await writeFile(gzipFile, 'corrupt');
  for (const isMissing of [false, true]) {
    if (isMissing) await rm(gzipFile);
    const { service: restarted } = await deploy('es.array.at');
    strictEqual(await restarted.bundles.has(unplannedId), false, 'bundles-4 #48');
    const identity = answer({ 'accept-encoding': 'identity' });
    await restarted.serve(identity.request, identity.response, unplannedId);
    strictEqual(identity.response.statusCode, 200, 'get-bundle-1 #20');
    strictEqual(Buffer.compare(identity.response.body, Buffer.from(unplannedScript)), 0, 'bundles-5 #8');
    const gzip = answer({ 'accept-encoding': 'gzip, identity;q=0' });
    await restarted.serve(gzip.request, gzip.response, unplannedId);
    strictEqual(gzip.response.statusCode, 406, 'serve-2 #18');
  }
  const { service: b } = await deploy('es.object.group-by', { br: true, gzip: true, identity: true });
  const oldId = a.plan.baseline.bundleId;
  for (const [header, expected] of [['identity', undefined], ['br, gzip', 'gzip'], [undefined, 'gzip']]) {
    const result = answer({ 'accept-encoding': header });
    await b.serve(result.request, result.response, oldId);
    strictEqual(result.response.statusCode, 200, 'get-bundle-1 #11');
    strictEqual(result.response.headers['content-encoding'], expected, 'get-bundle-1 #12');
    strictEqual(Buffer.compare(result.response.body, await a.bundles.get(oldId, expected ?? 'identity')), 0, 'get-bundle-1 #13');
  }
  const unsupported = answer({ 'accept-encoding': 'br, identity;q=0' });
  await b.serve(unsupported.request, unsupported.response, oldId);
  strictEqual(unsupported.response.statusCode, 406, 'get-bundle-1 #14');

  // Make the directory times disagree with the activation order after rollback.
  const earlier = new Date(Date.now() - 120_000);
  const later = new Date(Date.now() - 60_000);
  await utimes(generationFolder(join(directory, 'core-js-service'), a.plan.generation), earlier, earlier);
  await utimes(generationFolder(join(directory, 'core-js-service'), b.plan.generation), later, later);
  await deploy('es.array.at');
  const { service: c } = await deploy('es.string.replace-all');
  strictEqual(Buffer.compare(await c.bundles.get(oldId, 'identity'), await a.bundles.get(oldId, 'identity')), 0, 'bundles-4 #21');
  strictEqual(await c.bundles.get(b.plan.baseline.bundleId, 'identity'), null, 'bundles-4 #22');

  const pattern = /es\.array\.at|es\.object\.group-by|es\.promise\.try/;
  const filters = {
    directory: join(directory, 'filters'),
    scope: ['es.array.at', 'es.object.group-by', 'es.promise.try'],
    retain: 0,
  };
  const { service: regex } = await deploy('es.array.at', undefined, { ...filters, exclude: [pattern] });
  const previousId = regex.plan.baseline.bundleId;
  strictEqual((await requestBundle(regex, previousId, 'identity')).statusCode, 200, 'bundles-4: publish the first filtered URL');
  const { service: literal } = await deploy('es.array.at', undefined, { ...filters, exclude: [String(pattern)] });
  notStrictEqual(literal.plan.baseline.bundleId, previousId, 'buckets-4: the filters produce different scripts');
  strictEqual((await requestBundle(literal, previousId, 'identity')).statusCode, 404, 'bundles-4: zero retention drops the old URL');

  const variants = { directory: join(directory, 'variants'), retain: 2 };
  const { service: identity } = await deploy('es.array.at', { identity: true }, variants);
  const { service: gzip } = await deploy('es.array.at', { gzip: true }, variants);
  for (const send of [gzip.serve, gzip.serveScript]) {
    for (const [header, status] of [[[], 200], [[''], 406]]) {
      const { request, response } = answer({ 'accept-encoding': header });
      await send(request, response, oldId);
      strictEqual(response.statusCode, status, 'serve-2 #16');
    }
  }
  const { service: combined } = await deploy('es.string.replace-all', { identity: true }, variants);
  for (const [encoding, source] of [['identity', identity], ['gzip', gzip]]) {
    const result = answer({ 'accept-encoding': encoding });
    await combined.serve(result.request, result.response, oldId);
    strictEqual(result.response.statusCode, 200, 'get-bundle-1 #15');
    strictEqual(Buffer.compare(result.response.body, await source.bundles.get(oldId, encoding)), 0, 'get-bundle-1 #16');
  }
  strictEqual(await gzip.bundles.get(oldId, 'identity'), null, 'bundles-4 #23');

  const gzipOnly = { 'accept-encoding': 'gzip, identity;q=0' };
  const retainedGzip = await gzip.bundles.get(oldId, 'gzip');
  const { service: reopened } = await deploy('es.string.replace-all', { identity: true }, variants);
  for (const service of [combined, reopened]) {
    const result = answer(gzipOnly);
    await service.serve(result.request, result.response, oldId);
    strictEqual(result.response.statusCode, 200, 'get-bundle-1 #17');
    strictEqual(result.response.headers['content-encoding'], 'gzip', 'get-bundle-1 #18');
    strictEqual(Buffer.compare(result.response.body, retainedGzip), 0, 'bundles-4 #46');
  }
  const { service: reopenedGzip } = await deploy('es.array.at', { gzip: true }, variants);
  for (const service of [gzip, reopenedGzip]) {
    const plannedIdentity = answer({ 'accept-encoding': 'identity' });
    await service.serve(plannedIdentity.request, plannedIdentity.response, oldId);
    strictEqual(plannedIdentity.response.statusCode, 406, 'get-bundle-1 #19');
  }
  const currentFiles = await readdir(generationFolder(join(variants.directory, 'core-js-service'), combined.plan.generation));
  strictEqual(currentFiles.includes(`${ oldId }.js.gz`), false, 'bundles-4 #47');

  const originalGzip = answer({ 'accept-encoding': 'gzip' });
  await gzip.serve(originalGzip.request, originalGzip.response, oldId);
  const { service: recompressed } = await deploy('es.array.at', { gzip: { level: 0 } }, variants);
  const updated = answer({ 'accept-encoding': 'gzip', 'if-none-match': originalGzip.response.headers.etag });
  await recompressed.serve(updated.request, updated.response, oldId);
  strictEqual(updated.response.statusCode, 200, 'serve-1 #2');
  strictEqual(Buffer.compare(updated.response.body, await recompressed.bundles.get(oldId, 'gzip')), 0, 'serve-1 #3');

  const original = { directory: join(directory, 'original'), targets: { chrome: '100', ie: '11' } };
  const { service: initial } = await deploy('es.array.at', undefined, original);
  const replica = { ...original, directory: join(directory, 'replica') };
  const replacement = 'es.string.replace-all';
  const oldBaseline = initial.plan.baseline.bundleId;
  const freshReplica = await deploy(replacement, undefined, { ...original, directory: join(directory, 'empty') });
  const unknownOldId = answer({});
  await freshReplica.service.serve(unknownOldId.request, unknownOldId.response, oldBaseline);
  strictEqual(unknownOldId.response.statusCode, 404, 'bundles-4: an empty replica cannot serve an unknown ID');

  await cp(original.directory, replica.directory, { recursive: true });
  const { service: after } = await deploy(replacement, undefined, replica);
  const cachedPage = answer({ 'accept-encoding': 'identity' });
  await after.serve(cachedPage.request, cachedPage.response, oldBaseline);
  strictEqual(cachedPage.response.statusCode, 200, 'bundles-4 #24');
  strictEqual(Buffer.compare(cachedPage.response.body, await initial.bundles.get(oldBaseline, 'identity')), 0, 'bundles-4: copied bundle bytes');
  const remaining = await cacheEntries(join(replica.directory, 'core-js-service'));
  deepStrictEqual(remaining.toSorted(), [after.plan.generation, initial.plan.generation].map(generationName).toSorted(), 'bundles-4 #25');
  deepStrictEqual(await cacheEntries(join(original.directory, 'core-js-service')), [generationName(initial.plan.generation)], 'bundles-4: independent caches');

  // Recreate a pre-migration disk layout from its public hash inputs.
  const migration = { directory: join(directory, 'migration'), scope: ['es.array.at'], compression: { identity: true }, ignoreBrowserslistConfig: true, retain: 0 };
  const { coreJS, compat, builder } = createService(migration).config.versions;
  const versions = `core-js ${ coreJS }\n@core-js/compat ${ compat }\n@core-js/builder ${ builder }\nminify true\n`;
  function legacyId(input) {
    return createHash('sha256').update(versions + input).digest('hex').slice(0, 16);
  }
  for (const encoding of ['gzip', 'br']) {
    const compression = { [encoding]: {} };
    const previousGeneration = legacyId(`bundle-id-format 2\ntargets null\nes.array.at\ncompression ${ JSON.stringify(compression) }\n`);
    const current = createService({ ...migration, compression });
    notStrictEqual(current.plan.generation, previousGeneration, 'buckets-4 #18: replace caches built with mutable compressor options');
  }
  const root = join(migration.directory, 'core-js-service');
  const legacyGeneration = legacyId('targets null\nes.array.at\ncompression {"identity":{}}\n');
  const legacy = join(root, legacyGeneration);
  const obsolete = legacyId('es.array.at\n');
  await mkdir(legacy, { recursive: true });
  await writeFile(join(legacy, `${ obsolete }.js`), '/* old bundle */');
  await writeFile(join(legacy, `${ obsolete }.json`), JSON.stringify({ modules: migration.scope }));
  const upgraded = createService(migration);
  notStrictEqual(upgraded.plan.generation, legacyGeneration, 'buckets-4 #8: isolate the previous bundle ID format');
  await upgraded.start().warmed;
  const obsoleteResponse = answer({ 'accept-encoding': 'identity' });
  await upgraded.serve(obsoleteResponse.request, obsoleteResponse.response, obsolete);
  strictEqual(obsoleteResponse.response.statusCode, 404, 'bundles-4 #27');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [legacyGeneration, generationName(upgraded.plan.generation)].toSorted(), 'bundles-4 #28');

  // A declaration with no browsers keeps the full-range baseline but drops the browser buckets.
  const baselineOnly = createService({
    ...migration,
    targets: { node: '20' },
    warn() { /* This declaration intentionally excludes all browsers. */ },
  });
  await baselineOnly.start().warmed;
  notStrictEqual(baselineOnly.plan.generation, upgraded.plan.generation, 'buckets-4 #11');
  strictEqual(baselineOnly.plan.baseline.bundleId, upgraded.plan.baseline.bundleId, 'buckets-4 #10');
  const browserBucket = upgraded.plan.buckets.find(bucket => bucket.bundleId !== upgraded.plan.baseline.bundleId);
  const removed = answer({ 'accept-encoding': 'identity' });
  await baselineOnly.serve(removed.request, removed.response, browserBucket.bundleId);
  strictEqual(removed.response.statusCode, 404, 'bundles-4 #36');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [legacyGeneration, generationName(baselineOnly.plan.generation)].toSorted(), 'bundles-4 #37');
} finally {
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}
