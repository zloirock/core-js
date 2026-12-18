import { deepStrictEqual, match, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { brotliCompress } from 'node:zlib';
import { get, ServerResponse } from 'node:http';
import { buffer } from 'node:stream/consumers';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import compression from 'compression';
import express from 'express';
import { parseFragment } from 'parse5';
import polyfillService from '@core-js/service/express';
import createAdapter from '../../packages/core-js-service/internals/ui/adapter/express/index.js';
import { CHROME, IE } from './user-agent-fixtures.mjs';

const BUNDLE_OPTIONS = { scope: ['es.array.at', 'es.object.group-by'], targets: { chrome: '100', ie: '11' } };
const EMPTY_BUNDLE_OPTIONS = { scope: [], targets: { ie: '11' } };
// long enough for `compression` to bother with it - it leaves anything under a kilobyte alone
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>a page</title></head><body>${
  '<p>filler</p>'.repeat(120) }</body></html>`;

// only the beginning of a response is held and decoded; the rest leaves as it arrived. this page
// puts a two-byte character exactly across that boundary, where a decode of the held part alone
// would replace the half of it that is inside. the character is written as an escape so that the
// source itself stays ASCII - what reaches the response is the same two bytes either way
const HTML_PREFIX = 4096;
const OPENING = '<!doctype html><html><head><meta charset="utf-8">';
const LONG_PAGE = `${ OPENING }${ '.'.repeat(HTML_PREFIX - OPENING.length - 1) }\u044F</head><body>ok</body></html>`;

async function serve(build) {
  const reported = [];
  const app = express();

  build(app, options => polyfillService({ ...BUNDLE_OPTIONS, warn: message => reported.push(message), ...options }));

  const server = app.listen(0);

  await new Promise(resolve => server.once('listening', resolve));

  const { port } = server.address();

  const origin = `http://127.0.0.1:${ port }`;
  return {
    reported,
    async get(path, headers, method = 'GET', signal = undefined) {
      return fetch(origin + path, { headers, method, signal });
    },
    async getRaw(path, headers) {
      const response = await new Promise((resolve, reject) => get(origin + path, { headers }, resolve).on('error', reject));
      const body = await buffer(response);
      return { body, headers: response.headers, trailers: response.trailers, status: response.statusCode };
    },
    async close() {
      server.closeAllConnections();
      await promisify(server.close.bind(server))();
    },
  };
}

function observeMethods(response, methods, calls) {
  for (const method of methods) {
    const original = response[method];
    response[method] = function (...args) {
      calls.push([method, ...args]);
      return original.apply(this, args);
    };
  }
}

function srcOf(markup) {
  return /<script src="(?<src>[^"]+)"><\/script>/.exec(markup)?.groups.src ?? null;
}

function trailerValue(field, body) {
  const digest = createHash('sha256').update(body).digest('base64');
  return field === 'ETag' ? `"${ digest }"` : `sha-256=:${ digest }:`;
}

// the ordinary arrangement: the middleware after `compression`, an HTML page and a JSON endpoint
const gzipBody = 'x'.repeat(256 * 1024);
const gzipCallbacks = [];
const adaptedGzipCallbacks = [];
let endCallbackCount = 0;
let forwardedEndCallbacks = 0;

function streamGzip(callbacks) {
  return (request, response) => {
    response.type('html').write(OPENING);
    const isWritable = response.write(gzipBody, 'utf8', () => callbacks.push('write'));
    strictEqual(isWritable, false, 'adapter-7 #1');
    response.once('drain', () => {
      response.write('-tail', () => callbacks.push('tail'));
      response.end('done', 'utf8', () => callbacks.push('end'));
    });
  };
}

const multipart = '--part\r\nContent-Type: text/html\r\n\r\n<head></head>\r\n--part--';
let taggedPage;
const site = await serve((app, middleware) => {
  app.use(compression());
  app.get('/gzip-control', streamGzip(gzipCallbacks));
  const adapter = middleware();
  app.use(adapter);
  app.get('/end-callback', (request, response) => {
    response.type('html').end(PAGE, 'utf8', () => { endCallbackCount++; });
  });
  app.get('/forwarded-end', (request, response) => {
    const { end } = response;
    response.end = function (chunk, encoding, onEnd) {
      return end.call(this, chunk, encoding, onEnd);
    };
    response.type('html').end(PAGE, () => { forwardedEndCallbacks++; });
  });
  taggedPage = adapter.service.scriptTag(PAGE, { src: adapter.service.srcFor({ 'user-agent': CHROME }) });
  app.get('/tagged', (request, response) => response.vary('Origin').set('ETag', '"page"').type('html').send(taggedPage));
  app.get('/policies', (request, response) => {
    response.append('Content-Security-Policy', "default-src 'self'");
    response.append('Content-Security-Policy', "script-src 'none'");
    response.type('html').vary('Origin').send(PAGE);
  });
  app.get('/no-scripts', (request, response) => {
    response.set('Content-Security-Policy', "script-src 'none'").type('html').send(PAGE);
  });
  app.get('/multipart', (request, response) => {
    response.set('Content-Type', 'multipart/related; type="text/html"; boundary=part').end(multipart);
  });
  app.get('/tail', (request, response) => response.type('text').send('last'));
  app.get('/retyped-send', (request, response) => {
    response.type('html').write('first-');
    response.type('text').send('last');
  });
  app.get('/trailer/:field', (request, response) => {
    const { field } = request.params;
    response.type('html').set('Trailer', ['X-Result', field]);
    response.write(PAGE);
    response.addTrailers({ [field]: trailerValue(field, PAGE), 'X-Result': 'ok' });
    response.end();
  });
  app.get('/digest', (request, response) => {
    const digest = `sha-256=:${ createHash('sha256').update(PAGE).digest('base64') }:`;
    response.set('Content-Digest', digest).set('Repr-Digest', digest);
    if (request.query.blocked) response.set('Content-Security-Policy', "script-src 'none'");
    response.type('html').send(PAGE);
  });
  app.get('/', (request, response) => response.type('html').send(PAGE));
  app.get('/gzip', streamGzip(adaptedGzipCallbacks));
  app.get('/data', (request, response) => response.json({ ok: true }));
  app.get('/retyped-write', (request, response) => {
    response.type('html').write('first-');
    response.type('text').write('last');
    response.write(Buffer.from('-tail'));
    response.end('-done');
  });
  app.get('/retyped-end', (request, response) => {
    response.type('html').write('first-');
    response.type('text').end('last');
  });
  app.get('/chunked', (request, response) => {
    response.set('Content-Type', 'Text/HTML; charset=UTF-8');
    response.write('<!doctype html><html><head>');
    response.write('<meta charset="utf-8"><title>streamed</title></head><body>');
    response.end('</body></html>');
  });
  // `res.write` takes a Uint8Array as readily as a string, and encoders and stream pipes hand it one
  app.get('/bytes', (request, response) => {
    response.type('html');
    response.write(new TextEncoder().encode('<!doctype html><html><head><meta charset="utf-8">'));
    response.end(new TextEncoder().encode('<title>\u0431\u0430\u0439\u0442\u044B</title></head><body>x</body></html>'));
  });
  // an HTML response with no body at all
  app.get('/empty', (request, response) => response.type('html').end());
  // a page longer than the scanned prefix, with a multi-byte character straddling its boundary
  app.get('/long', (request, response) => {
    response.type('html').write(OPENING);
    response.write(Buffer.alloc(0));
    response.end(LONG_PAGE.slice(OPENING.length));
  });
  // an application that already varies its pages by the visitor, as server-side device detection does
  app.get('/varied', (request, response) => response.type('html').vary('User-Agent').send(PAGE));
  // and one that declares its headers the other way: `writeHead` puts them on the wire before the
  // body is written, so from the flush onwards none of them can be repaired
  app.get('/sent', (request, response) => {
    const body = request.query.tagged ? taggedPage : PAGE;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.setHeader('content-length', Buffer.byteLength(body));
    response.writeHead(200);
    if (request.query.tagged === 'split') {
      response.write(OPENING);
      return response.end(body.slice(OPENING.length));
    }
    response.end(body);
  });
  // the same call carrying the type, which is how a bare Node handler writes one. `getHeader` does
  // not see what went through `writeHead`, so the response never looks like HTML from in here
  app.get('/undeclared', (request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(PAGE);
  });
});

try {
  const page = await site.get('/', { 'user-agent': CHROME });
  const markup = await page.text();
  const src = srcOf(markup);

  // the tag over a real response: after the charset declaration, and before anything of the
  // application
  ok(src !== null, 'script-tag-1 #26');
  match(markup, /<meta charset="utf-8"><script src="\/__core-js\/[\da-f]+\.js"><\/script><title>/, 'script-tag-2 #8');

  // the headers the insertion made wrong are gone. `Content-Length` no longer matches the body,
  // and Express computed the `ETag` from the body BEFORE the edit
  strictEqual(page.headers.get('content-length'), null, 'adapter-2 #1');
  strictEqual(page.headers.get('etag'), null, 'adapter-2 #2');

  // and the header the insertion made INCOMPLETE: the address in the tag was chosen by the
  // `User-Agent`, so the page stopped being one document for every visitor. `compression` adds its
  // own field on the way out - we are outside it - and both have to be there
  strictEqual(page.headers.get('vary'), 'user-agent, accept-encoding', 'adapter-2 #3');

  // registered after `compression`, we saw the body first - and the response still reaches the
  // client compressed
  strictEqual(page.headers.get('content-encoding'), 'gzip', 'adapter-1 #1');
  deepStrictEqual(site.reported, [], 'adapter-1 #2');

  const gzipHeaders = { 'accept-encoding': 'gzip', 'user-agent': CHROME };
  const control = await site.get('/gzip-control', gzipHeaders, 'GET', AbortSignal.timeout(10_000));
  strictEqual(await control.text(), `${ OPENING }${ gzipBody }-taildone`, 'adapter-3 #20');
  const streamedGzip = await site.get('/gzip', gzipHeaders, 'GET', AbortSignal.timeout(10_000));
  strictEqual(streamedGzip.headers.get('content-encoding'), 'gzip', 'adapter-1 #9');
  strictEqual(await streamedGzip.text(), `${ OPENING }<script src="${ src }"></script>${ gzipBody }-taildone`, 'adapter-3 #8');
  deepStrictEqual(adaptedGzipCallbacks, gzipCallbacks, 'adapter-7 #2');

  const endedWithCallback = await site.get('/end-callback', { 'accept-encoding': 'identity', 'user-agent': CHROME });
  strictEqual(await endedWithCallback.text(), markup, 'adapter-3 #45');
  strictEqual(endCallbackCount, 1, 'adapter-7 #12');
  const forwarded = await site.get('/forwarded-end', { 'accept-encoding': 'identity', 'user-agent': CHROME });
  strictEqual(await forwarded.text(), markup, 'adapter-3 #46');
  strictEqual(forwardedEndCallbacks, 1, 'adapter-7 #13');

  const retyped = await site.get('/retyped-write', { 'accept-encoding': 'gzip' }, 'GET', AbortSignal.timeout(10_000));
  strictEqual(retyped.headers.get('content-encoding'), 'gzip', 'adapter-1 #10');
  strictEqual(await retyped.text(), 'first-last-tail-done', 'adapter-3 #15');
  const ended = await site.get('/retyped-end', { 'accept-encoding': 'gzip' }, 'GET', AbortSignal.timeout(10_000));
  strictEqual(await ended.text(), 'first-last', 'adapter-3 #16');

  const tail = await site.get('/tail', { 'accept-encoding': 'identity' });
  const tailETag = tail.headers.get('etag');
  ok(tailETag, 'adapter-2 #42');
  const retypedPage = await site.get('/retyped-send', { 'accept-encoding': 'identity' });
  strictEqual(retypedPage.status, 200, 'adapter-2 #43');
  strictEqual(await retypedPage.text(), 'first-last', 'adapter-3 #44');
  strictEqual(retypedPage.headers.get('content-length'), null, 'adapter-2 #45');
  strictEqual(retypedPage.headers.get('etag'), null, 'adapter-2 #46');
  const fresh = await site.get('/retyped-send', {
    'accept-encoding': 'identity',
    'if-none-match': tailETag,
    'cache-control': 'max-age=0',
  });
  strictEqual(fresh.status, 304, 'adapter-2 #88');
  strictEqual(fresh.headers.get('etag'), tailETag, 'adapter-2 #89');
  strictEqual(await fresh.text(), '', 'adapter-2 #90');

  for (const browser of [CHROME, IE]) {
    const tagged = await site.get('/tagged', {
      'user-agent': browser,
      'accept-encoding': 'identity',
    });
    const body = await tagged.text();
    strictEqual(body === taggedPage, browser === CHROME, 'adapter-2 #47');
    strictEqual(tagged.headers.get('vary'), 'origin, user-agent, accept-encoding', 'adapter-2 #48');
    strictEqual(tagged.headers.get('etag'), browser === CHROME ? '"page"' : null, 'adapter-2 #49');
  }
  for (const method of ['GET', 'HEAD']) {
    const blocked = await site.get('/no-scripts', { 'accept-encoding': 'identity' }, method);
    strictEqual(await blocked.text(), method === 'GET' ? PAGE : '', 'adapter-2 #50');
    ok(!blocked.headers.get('vary')?.toLowerCase().includes('user-agent'), 'adapter-2 #51');
  }
  const policies = await site.get('/policies', { 'accept-encoding': 'identity' });
  strictEqual(await policies.text(), PAGE, 'script-tag-3 #25');
  ok(policies.headers.get('etag'), 'adapter-2 #98');
  ok(!policies.headers.get('vary').toLowerCase().includes('user-agent'), 'adapter-2 #99');
  const modified = await site.get('/digest', { 'accept-encoding': 'identity' });
  ok(srcOf(await modified.text()), 'adapter-2 #100');
  strictEqual(modified.headers.get('content-digest'), null, 'adapter-2 #101');
  const unmodified = await site.get('/digest?blocked=1', { 'accept-encoding': 'identity' });
  const digest = createHash('sha256').update(await unmodified.text()).digest('base64');
  strictEqual(unmodified.headers.get('content-digest'), `sha-256=:${ digest }:`, 'adapter-2 #102');
  strictEqual(modified.headers.get('repr-digest'), null, 'adapter-2 #104');
  strictEqual(unmodified.headers.get('repr-digest'), `sha-256=:${ digest }:`, 'adapter-2 #105');
  for (const field of ['Content-Digest', 'Repr-Digest', 'ETag']) {
    const { body, trailers } = await site.getRaw(`/trailer/${ field }`);
    deepStrictEqual(body, Buffer.from(PAGE), 'adapter-1 #13');
    strictEqual(trailers[field.toLowerCase()], trailerValue(field, body), 'adapter-2 #106');
    strictEqual(trailers['x-result'], 'ok', 'adapter-2 #107');
  }
  const parts = await site.get('/multipart', { 'accept-encoding': 'identity' });
  strictEqual(await parts.text(), multipart, 'adapter-1 #8');

  // an application that says it already varies by the visitor is not told twice
  const varied = await site.get('/varied', { 'user-agent': CHROME });

  ok(srcOf(await varied.text()) !== null, 'adapter-2 #4');
  strictEqual(varied.headers.get('vary'), 'user-agent, accept-encoding', 'adapter-2 #5');

  // nothing was inserted into a response with no body, so nothing of ours is said about it either
  const nothing = await site.get('/empty', { 'user-agent': CHROME });

  strictEqual((await nothing.text()).length, 0, 'adapter-2 #6');
  strictEqual((nothing.headers.get('vary') ?? '').toLowerCase().includes('user-agent'), false, 'adapter-2 #7');

  // a visitor at the other end of the floor is sent to another bundle
  const old = await site.get('/', { 'user-agent': IE });

  notStrictEqual(srcOf(await old.text()), src, 'Chrome and IE receive distinct script URLs');

  // the bundle itself
  const bundle = await site.get(src, { 'user-agent': CHROME, 'accept-encoding': 'gzip' });
  const bytes = Buffer.from(await bundle.arrayBuffer());

  strictEqual(bundle.status, 200, 'the injected script URL returns HTTP 200');
  strictEqual(bundle.headers.get('content-type'), 'text/javascript; charset=utf-8', 'the bundle has a JavaScript content type');
  strictEqual(bundle.headers.get('cache-control'), 'public, max-age=31536000, immutable, no-transform', 'serve-1 #18');
  strictEqual(bundle.headers.get('vary'), 'accept-encoding', 'serve-1 #19');
  ok(bundle.headers.get('etag').includes('gzip'), 'serve-1 #20');
  // fetch decompresses on its own, so what arrives is the script
  ok(bytes.toString('utf8').includes('core-js'), 'the decoded response contains the core-js bundle');

  const revalidated = await site.get(src, { 'if-none-match': bundle.headers.get('etag'), 'accept-encoding': 'gzip' });

  strictEqual(revalidated.status, 304, 'serve-1 #21');

  // an identifier nobody planned is a 404 and nothing else
  strictEqual((await site.get('/__core-js/0123456789abcdef.js')).status, 404, 'serve-2 #3');

  // a response that is not HTML is not touched, and neither is its `Content-Length`
  const data = await site.get('/data');

  strictEqual(await data.text(), '{"ok":true}', 'adapter-1 #14');
  strictEqual(data.headers.get('etag') === null, false, 'adapter-1 #15');

  // a response written in pieces: the prefix is buffered, the tag goes in, the rest streams
  const streamed = await site.get('/chunked', { 'user-agent': CHROME });
  const streamedMarkup = await streamed.text();

  match(streamedMarkup, /<meta charset="utf-8"><script src="\/__core-js\/[\da-f]+\.js"><\/script><title>/,
    'adapter-3 #47');
  ok(streamedMarkup.endsWith('</body></html>'), 'adapter-3 #48');

  // a chunk that is a Uint8Array rather than a Buffer or a string: `String(view)` would turn it
  // into the comma-separated list of its byte VALUES, destroying the response rather than
  // mis-decoding it
  const encoded = await site.get('/bytes', { 'user-agent': CHROME });
  const bytesMarkup = await encoded.text();

  match(bytesMarkup, /<meta charset="utf-8"><script src="\/__core-js\/[\da-f]+\.js"><\/script><title>/,
    'adapter-3 #49');
  ok(bytesMarkup.includes('<title>\u0431\u0430\u0439\u0442\u044B</title>'), 'adapter-3 #50');

  // a response with no body is not given one: an empty page holding nothing but our tag is not a
  // page, and a 304 with a body is a protocol violation
  const empty = await site.get('/empty', { 'user-agent': CHROME });

  strictEqual(await empty.text(), '', 'an empty HTML page stays empty');
  strictEqual(empty.status, 200, 'an empty page keeps its status');

  // the body past the scanned beginning comes through byte for byte, boundary character included
  const long = await site.get('/long', { 'user-agent': CHROME });
  const longMarkup = await long.text();

  ok(srcOf(longMarkup), 'adapter-3 #18');
  strictEqual(longMarkup.replace(/<script src="\/__core-js\/[\da-f]+\.js"><\/script>/, ''), LONG_PAGE,
    'adapter-3 #51');
  ok(longMarkup.includes('\u044F</head>'), 'adapter-3 #52');

  // the route answers a HEAD as it answers a GET, minus the body
  const head = await site.get(src, { method: 'HEAD' }, 'HEAD');

  strictEqual(head.status, 200, 'serve-1 #22');
  strictEqual(await head.text(), '', 'serve-1 #23');
  strictEqual(head.headers.get('etag'), bundle.headers.get('etag'), 'serve-1 #24');

  // the page Express generates for a route nobody wrote is HTML as well, and it carries
  // `default-src 'none'`. a browser asks for `/favicon.ico` on its own, so a tag there - and a
  // complaint about a policy the developer never wrote - would greet every first visit
  const missing = await site.get('/nothing-here', { 'user-agent': CHROME });

  strictEqual(missing.status, 404, 'the unmatched page keeps its 404 status');
  strictEqual(srcOf(await missing.text()), null, 'script-tag-3 #34');
  deepStrictEqual(site.reported, [], 'script-tag-3 #35');

  // headers already on the wire: the tag would leave `Content-Length` describing a shorter body,
  // and the client would be handed the page cut off at that length. So the page goes out whole and
  // without a tag, and the developer is told which call did it
  for (const tagged of ['whole', 'split']) {
    const sentTagged = await site.get(`/sent?tagged=${ tagged }`, { 'user-agent': CHROME });
    strictEqual(await sentTagged.text(), taggedPage, 'adapter-3 #41');
    deepStrictEqual(site.reported, [], `adapter-2 #109: ${ tagged }`);
  }

  const sent = await site.get('/sent', { 'user-agent': CHROME });
  const sentMarkup = await sent.text();

  strictEqual(sentMarkup, PAGE, 'adapter-3 #31');
  strictEqual(site.reported.length, 1, 'adapter-2 #10');
  match(site.reported[0], /`res.setHeader` rather than `res.writeHead`/, 'adapter-2 #11');

  // and the miss that says nothing at all without this: the page is whole, has no tag, and the only
  // way anyone learns that the polyfills never arrived is that the document begins like one
  const undeclared = await site.get('/undeclared', { 'user-agent': CHROME });
  const undeclaredMarkup = await undeclared.text();

  strictEqual(undeclaredMarkup, PAGE, 'adapter-2 #12');
  strictEqual(srcOf(undeclaredMarkup), null, 'adapter-2 #13');
} finally {
  try {
    await site.close();
  } catch (error) {
    // a server left listening cannot break a run, and a failure to close it must not speak for the
    // assertions above
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

// Observing or protecting the incoming headers must preserve the selected representation.
const conditions = await serve((app, middleware) => {
  function sendPage(request, response) {
    if (request.path === '/rewritten') request.headers['if-none-match'] = '"source"';
    response.type('html').set('ETag', '"source"').vary('Origin');
    if (request.path === '/explicit') return response.status(304).send();
    return response.send(PAGE);
  }
  app.use('/native', sendPage);
  app.use((request, response, next) => {
    response.locals.incoming = request.headers;
    next();
  });
  app.use('/frozen', (request, response, next) => {
    Object.freeze(request.headers);
    next();
  });
  app.use(middleware(EMPTY_BUNDLE_OPTIONS));
  app.use('/copied', (request, response, next) => {
    request.headers = { ...request.headers };
    next();
  });
  app.use('/sealed', (request, response, next) => {
    Object.seal(request.headers);
    next();
  });
  app.use('/logged', (request, response, next) => {
    const { end } = response;
    response.end = function (...args) {
      JSON.stringify(request.headers);
      return end.apply(this, args);
    };
    next();
  });
  app.get('/captured', (request, response) => {
    response.type('html');
    response.locals.incoming['x-locale'] = 'fr';
    const locale = request.get('x-locale');
    const condition = request.get('if-none-match');
    response.type('json').send({ locale, condition });
  });
  app.use(sendPage);
});
try {
  const captured = await conditions.get('/captured', { 'if-none-match': '"source"' });
  deepStrictEqual(await captured.json(), { locale: 'fr', condition: '"source"' }, 'adapter-8 #6');
  for (const [method, tag] of [['GET', '"source"'], ['HEAD', '"source"'], ['GET', '*'], ['HEAD', '"stale"'], ['GET', '"stale"']]) {
    const headers = { 'if-none-match': tag, 'cache-control': 'max-age=0' };
    for (const path of ['/logged', '/copied', '/frozen', '/sealed', '/explicit', '/rewritten']) {
      const native = await conditions.get(`/native${ path }`, headers, method);
      const adapted = await conditions.get(path, headers, method);
      strictEqual(adapted.status, native.status, `adapter-2 #83: ${ path }`);
      const body = await native.text();
      if (method === 'GET' && native.status === 200) {
        ok(srcOf(await adapted.text()), 'adapter-2 #82');
        continue;
      }
      for (const name of ['etag', 'vary', 'content-length']) {
        strictEqual(adapted.headers.get(name), native.headers.get(name), `adapter-2 #84: ${ path } ${ name }`);
      }
      strictEqual(await adapted.text(), body, `adapter-2 #85: ${ path }`);
    }
  }
} finally {
  await conditions.close();
}

// Express send() computes length and ETag from its argument, even after an earlier write().
for (const delivery of ['bundle', 'fixed']) {
  const tailBody = 'caf\u00E9';
  let prefix;
  const pages = await serve((app, middleware) => {
    const adapter = middleware({ ...EMPTY_BUNDLE_OPTIONS, delivery });
    prefix = adapter.service.scriptTag(OPENING, { src: adapter.service.srcFor({ 'user-agent': CHROME }) });
    app.use('/wrapped/:action', (request, response, next) => {
      const { send } = response;
      const { action } = request.params;
      response.send = function (...args) {
        if (action === 'replace') this.set('ETag', '"v2"');
        else this.removeHeader('ETag');
        return send.apply(this, args);
      };
      next();
    });
    app.use(adapter);
    app.get('/tail', (request, response) => response.type('text').send(tailBody));
    app.get('/whole/:method', (request, response) => {
      response.type('html').set('Content-Length', String(Buffer.byteLength(prefix + tailBody))).set('ETag', '"whole"');
      response.write(prefix);
      if (request.params.method === 'end') response.end(tailBody);
      else response.send(tailBody);
    });
    app.get('/wrapped/:action', (request, response) => {
      response.type('html').set('ETag', '"v1"').write(prefix);
      response.send(tailBody);
    });
    app.get('/validator/:action', (request, response) => {
      response.type('html').set('ETag', '"v1"').write(prefix);
      response.get('ETag');
      if (request.params.action === 'replace') response.set('ETag', '"v2"');
      else response.removeHeader('ETag');
      response.send(tailBody);
    });
    app.get('/:page', (request, response) => {
      const isBlocked = request.params.page === 'blocked';
      response.type('html').vary('Origin');
      if (isBlocked) response.set('Content-Security-Policy', "script-src 'none'");
      response.write(isBlocked ? OPENING : prefix);
      response.send(tailBody);
    });
  });
  try {
    const headers = { 'user-agent': CHROME, 'accept-encoding': 'identity' };
    const tail = await pages.get('/tail', headers);
    const tailTag = tail.headers.get('etag');
    await tail.text();
    ok(tailTag, 'adapter-2 #52');
    for (const method of ['end', 'send']) {
      for (const condition of [{}, { 'if-none-match': '"different"' }]) {
        const whole = await pages.get(`/whole/${ method }`, { ...headers, ...condition });
        strictEqual(whole.headers.get('etag'), method === 'end' ? '"whole"' : null, 'adapter-2 #57');
        const length = method === 'end' ? String(Buffer.byteLength(prefix + tailBody)) : null;
        strictEqual(whole.headers.get('content-length'), length, 'adapter-2 #58');
        strictEqual(await whole.text(), prefix + tailBody, 'adapter-3 #35');
      }
    }

    for (const phase of ['validator', 'wrapped']) {
      for (const action of ['replace', 'remove']) {
        for (const condition of [{}, { 'if-none-match': '"v1"', 'cache-control': 'max-age=0' }]) {
          const result = await pages.get(`/${ phase }/${ action }`, { ...headers, ...condition });
          strictEqual(result.status, 200, 'adapter-2 #80');
          strictEqual(result.headers.get('etag'), null, 'adapter-2 #70');
          strictEqual(await result.text(), prefix + tailBody, 'adapter-3 #36');
        }
      }
    }

    for (const page of ['tagged', 'blocked']) {
      const expected = (page === 'tagged' ? prefix : OPENING) + tailBody;
      const vary = delivery === 'bundle' && page === 'tagged' ? 'origin, user-agent, accept-encoding' : 'Origin';
      for (const condition of [{}, { range: 'bytes=0-2' }]) {
        const response = await pages.get(`/${ page }`, { ...headers, 'cache-control': 'max-age=0', ...condition });
        strictEqual(response.status, 200, 'adapter-2 #53');
        const length = response.headers.get('content-length');
        ok(length === null || Number(length) === Buffer.byteLength(expected), 'adapter-2 #54');
        notStrictEqual(response.headers.get('etag'), tailTag, 'adapter-2 #55');
        strictEqual(response.headers.get('vary'), vary, 'adapter-2 #56');
        strictEqual(await response.text(), expected, 'adapter-3 #34');
      }
      for (const tag of ['*', tailTag]) {
        const response = await pages.get(`/${ page }`, { ...headers, 'if-none-match': tag, 'cache-control': 'max-age=0' });
        strictEqual(response.status, 304, 'adapter-2 #59');
        strictEqual(response.headers.get('vary'), 'Origin', 'adapter-2 #60');
        strictEqual(response.headers.get('etag'), tailTag, 'adapter-2 #61');
        strictEqual(response.headers.get('content-length'), null, 'adapter-2 #62');
        strictEqual(await response.text(), '', 'adapter-2 #63');
      }
    }
  } finally {
    await pages.close();
  }
}

const bodylessWrites = [];
const utf16 = Buffer.from('<html>test</html>', 'utf16le');
const bodyRules = await serve((app, middleware) => {
  app.use('/no-content', compression());
  app.use('/bodyless', (request, response, next) => {
    observeMethods(response, ['write'], bodylessWrites);
    next();
  });
  app.use(middleware(EMPTY_BUNDLE_OPTIONS));
  app.get('/bodyless/:status', (request, response) => {
    response.type('html').write(OPENING);
    response.type('text').status(Number(request.params.status)).send('tail');
  });
  app.get('/no-content/:status', (request, response) => {
    response.status(Number(request.params.status)).type('text').write('');
    if (!response.headersSent) response.status(200);
    response.write('discarded');
    response.end('tail');
  });
  app.head('/head-stream', (request, response) => {
    response.type('html').vary('Origin').set('ETag', '"page"');
    response.write(OPENING);
    response.end('tail');
  });
  app.get('/utf8', (request, response) => {
    const bytes = Buffer.from(`\uFEFF${ LONG_PAGE }`);
    response.type('html').write(bytes.subarray(0, 1));
    response.end(bytes.subarray(1));
  });
  // A proxy forwarding Node's headersDistinct passes even a single value as an array.
  app.get('/forwarded/:charset', (request, response) => {
    const { charset } = request.params;
    response.setHeader('Content-Type', [`text/html; charset=${ charset }`]);
    response.end(charset === 'utf-16le' ? utf16 : PAGE);
  });
  app.get('/utf16/:format', (request, response) => {
    const { format } = request.params;
    response.set('Content-Type', format === 'header' ? 'text/html; charset="UTF-16LE"' : 'text/html');
    if (format !== 'header') {
      const bom = Buffer.from(format === 'le' ? [0xFF, 0xFE] : [0xFE, 0xFF]);
      response.write(bom.subarray(0, 1));
      response.write(bom.subarray(1));
    }
    response.end(format === 'be' ? Buffer.from(utf16).swap16() : utf16);
  });
});
try {
  for (const status of [204, 205, 304]) {
    const response = await bodyRules.get(`/bodyless/${ status }`);
    strictEqual(response.status, status, 'adapter-2 #64');
    strictEqual(await response.text(), '', 'adapter-2 #65');
    deepStrictEqual(bodylessWrites, [], 'adapter-2 #66');
  }
  for (const status of [204, 205]) {
    const noContent = await bodyRules.getRaw(`/no-content/${ status }`, { 'accept-encoding': 'gzip' });
    strictEqual(noContent.status, status, 'adapter-2 #103');
    strictEqual(noContent.body.length, 0, 'adapter-2 #108');
  }
  const head = await bodyRules.get('/head-stream', {}, 'HEAD');
  strictEqual(head.status, 200, 'adapter-2 #72');
  strictEqual(head.headers.get('vary'), 'Origin', 'adapter-2 #73');
  strictEqual(head.headers.get('etag'), '"page"', 'adapter-2 #74');
  strictEqual(await head.text(), '', 'adapter-2 #75');
  const utf8 = await bodyRules.get('/utf8');
  const markup = Buffer.from(await utf8.arrayBuffer()).toString('utf8');
  const src = srcOf(markup);
  ok(src, 'adapter-3 #37');
  const expectedMarkup = LONG_PAGE.replace(OPENING, `${ OPENING }<script src="${ src }"></script>`);
  strictEqual(markup, `\uFEFF${ expectedMarkup }`, 'adapter-3 #38');
  const forwarded = await bodyRules.get('/forwarded/utf-8');
  ok(srcOf(await forwarded.text()), 'adapter-1 #16');
  const forwardedUTF16 = await bodyRules.get('/forwarded/utf-16le');
  deepStrictEqual(Buffer.from(await forwardedUTF16.arrayBuffer()), utf16, 'adapter-1 #17');
  for (const format of ['header', 'le', 'be']) {
    const response = await bodyRules.get(`/utf16/${ format }`);
    const result = Buffer.from(await response.arrayBuffer());
    const expected = format === 'header' ? utf16 : Buffer.concat([Buffer.from([0xFF, 0xFE]), utf16]);
    deepStrictEqual(format === 'be' ? result.swap16() : result, expected, 'adapter-1 #11');
  }
} finally {
  await bodyRules.close();
}

// The route sends the tail only after the client receives bytes from the first write.
for (const [type, prefix] of [
  ['html', OPENING.padEnd(HTML_PREFIX, '.')],
  ['html', OPENING.padEnd(HTML_PREFIX + 1, '.')],
  ['text', 'plain'],
]) {
  const calls = [];
  const receivedPrefix = Promise.withResolvers();
  const streaming = await serve((app, middleware) => {
    app.use(middleware({ ...EMPTY_BUNDLE_OPTIONS, delivery: 'fixed' }));
    app.use((request, response, next) => {
      observeMethods(response, ['write', 'end'], calls);
      next();
    });
    app.get('/', async (request, response) => {
      response.type(type).write(prefix, 'utf8');
      await receivedPrefix.promise;
      response.write('-tail');
      response.end();
    });
  });
  try {
    const response = await streaming.get('/', { 'accept-encoding': 'identity' }, 'GET', AbortSignal.timeout(10_000));
    const chunks = [];
    for await (const chunk of response.body) {
      chunks.push(chunk);
      receivedPrefix.resolve();
    }
    const expected = prefix.replace(OPENING, `${ OPENING }<script src="/__core-js/polyfills.js"></script>`);
    strictEqual(Buffer.concat(chunks).toString(), `${ expected }-tail`, 'adapter-3 #33');
    deepStrictEqual(calls, [['write', prefix, 'utf8'], ['write', '-tail'], ['end']], 'adapter-8 #1');
  } finally {
    receivedPrefix.resolve();
    await streaming.close();
  }
}

for (const bufferedPrefix of ['', OPENING]) {
  const receivedPrefix = Promise.withResolvers();
  const streaming = await serve((app, middleware) => {
    app.use(middleware(EMPTY_BUNDLE_OPTIONS));
    app.get('/', async (request, response) => {
      response.type('html').set('ETag', '"page"');
      if (bufferedPrefix) response.write(bufferedPrefix);
      response.flushHeaders();
      response.write('first');
      await receivedPrefix.promise;
      response.end('last');
    });
  });
  try {
    const response = await streaming.get('/', {}, 'GET', AbortSignal.timeout(10_000));
    const expectedPrefix = `${ bufferedPrefix }first`;
    let body = '';
    for await (const chunk of response.body) {
      body += Buffer.from(chunk).toString();
      if (body === expectedPrefix) receivedPrefix.resolve();
    }
    strictEqual(body, `${ expectedPrefix }last`, 'adapter-3 #39');
    strictEqual(response.headers.get('etag'), '"page"', 'adapter-3 #40');
  } finally {
    receivedPrefix.resolve();
    await streaming.close();
  }
}

// mounted under a path, which is how a service gets added to an application that already has its
// own routing. A router strips its own path from everything it hands on, so the address the tag
// carries has to be written from the mount point and not from the root
const mounted = await serve((app, middleware) => {
  app.use('/app', middleware({ ...EMPTY_BUNDLE_OPTIONS, route: '/assets/js' }));
  app.get('/app', (request, response) => response.type('html').send(PAGE));
});

try {
  const page = await mounted.get('/app', { 'user-agent': CHROME });
  const src = srcOf(await page.text());

  match(src, /^\/app\/assets\/js\/[\da-f]{16}\.js$/, 'adapter-5 #1');
  // with no `compression` in front of it the page still names `Accept-Encoding`: the address in the
  // tag can be chosen by it, and Firefox on iOS sends one string from iOS 15 and from iOS 26 alike
  strictEqual(page.headers.get('vary'), 'user-agent, accept-encoding', 'adapter-2 #16');

  const bundle = await mounted.get(src, { 'user-agent': CHROME });

  strictEqual(bundle.status, 200, 'adapter-5 #2');
  strictEqual(bundle.headers.get('content-type'), 'text/javascript; charset=utf-8', 'adapter-5 #3');
  deepStrictEqual(mounted.reported, [], 'adapter-5 #4');
} finally {
  try {
    await mounted.close();
  } catch (error) {
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

const pagePolicies = ["script-src 'nonce-page' 'nonce-wrapper'", "script-src-elem 'nonce-page' 'nonce-wrapper'"];
const wrappedPolicy = await serve((app, middleware) => {
  const adapter = middleware({ ...EMPTY_BUNDLE_OPTIONS, delivery: 'fixed' });
  const { scriptTag } = adapter.service;
  adapter.service.scriptTag = (prefix, { src, csp }) => {
    deepStrictEqual(csp, pagePolicies, 'script-tag-3 #31');
    return scriptTag(prefix, { src, csp: "script-src 'nonce-wrapper'" });
  };
  app.use(adapter);
  app.get('/', (request, response) => {
    response.set('Content-Security-Policy', pagePolicies);
    response.type('html').end('<head>');
  });
});
try {
  const page = await wrappedPolicy.get('/');
  strictEqual(await page.text(), '<head><script src="/__core-js/polyfills.js" nonce="wrapper"></script>', 'script-tag-3 #32');
} finally {
  await wrappedPolicy.close();
}

for (const delivery of ['fixed', 'bundle']) {
  let pageHTML = '<head>';
  const localized = await serve((app, middleware) => {
    app.use('/app', middleware({ ...EMPTY_BUNDLE_OPTIONS, delivery, route: '/menu-\u00E9 files/%2Fassets/&copy;/' }));
    app.get('/app', (request, response) => {
      response.set('Content-Security-Policy', ["default-src 'nonce-other' 'nonce-kept'", "script-src 'nonce-kept'"]);
      response.type('html').send(pageHTML);
    });
  });
  try {
    const first = await localized.get('/app');
    pageHTML = await first.text();
    const [tag] = parseFragment(pageHTML).childNodes;
    const { src, nonce } = Object.fromEntries(tag.attrs.map(({ name, value }) => [name, value]));
    match(src, /^\/app\/menu-%C3%A9%20files\/%2Fassets\/&copy;\/(?:polyfills|[\da-f]{16})\.js$/, 'adapter-5 #11');
    strictEqual(nonce, 'kept', 'script-tag-3 #30');
    const script = await localized.get(src);
    strictEqual(script.status, 200, 'adapter-5 #12');
    const second = await localized.get('/app');
    strictEqual(await second.text(), pageHTML, 'script-tag-1 #21');
  } finally {
    await localized.close();
  }
}

// A mount prefix also applies when the application leaves the service route at its default.
for (const delivery of ['bundle', 'fixed']) {
  const defaults = await serve((app, middleware) => {
    app.use(compression({ threshold: 0 }));
    app.use('/app', middleware({ delivery, scope: ['es.array.at'], targets: { ie: '11' } }));
    app.get('/app', (request, response) => response.type('html').send(PAGE));
  });
  try {
    const page = await defaults.get('/app', { 'user-agent': IE });
    const src = srcOf(await page.text());
    if (delivery === 'fixed') strictEqual(src, '/app/__core-js/polyfills.js', 'adapter-6 #8');
    else match(src, /^\/app\/__core-js\/[\da-f]{16}\.js$/, 'adapter-5 #8');
    // The service stores gzip and identity. A request for br selects identity.
    const headers = { 'user-agent': IE, 'accept-encoding': 'br' };
    const identity = await defaults.getRaw(src, headers);
    strictEqual(identity.status, 200, 'adapter-5 #9');
    strictEqual(identity.headers['content-type'], 'text/javascript; charset=utf-8', 'adapter-5 #10');
    strictEqual(identity.headers['content-encoding'], undefined, 'serve-1 #7');
    const head = await defaults.get(src, headers, 'HEAD');
    strictEqual(head.headers.get('content-encoding'), null, 'serve-1 #16');
    strictEqual(head.headers.get('content-length'), String(identity.body.length), 'serve-1 #8');
    strictEqual(head.headers.get('etag'), identity.headers.etag, 'serve-1 #9');
    const gzip = await defaults.getRaw(src, { ...headers, 'accept-encoding': 'gzip' });
    strictEqual(gzip.headers['content-encoding'], 'gzip', 'serve-1 #10');
    notStrictEqual(gzip.headers.etag, identity.headers.etag, 'serve-1 #11');
  } finally {
    await defaults.close();
  }
}

// the other way to put the service behind a prefix: mounted at the root, with the prefix inside
// `route`. Both arrangements have to keep working, and this one is what an application already
// carrying its own base path does
const prefixed = await serve((app, middleware) => {
  app.use(middleware({ ...EMPTY_BUNDLE_OPTIONS, route: '/app/__core-js' }));
  app.get('/app', (request, response) => response.type('html').send(PAGE));
});

try {
  const page = await prefixed.get('/app', { 'user-agent': CHROME });
  const src = srcOf(await page.text());

  ok(src.startsWith('/app/__core-js/'), `adapter-5 #6: the tag says ${ src }`);

  const bundle = await prefixed.get(src, { 'user-agent': CHROME });

  strictEqual(bundle.status, 200, 'adapter-5 #7');
} finally {
  try {
    await prefixed.close();
  } catch (error) {
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

// the fixed address: one tag for every browser, the bundle chosen when the script is asked for.
// mounted under a path, so that the tag has to carry the mount point here as well
let fixedService;
const fixed = await serve((app, middleware) => {
  const adapter = middleware({ delivery: 'fixed', route: '/assets/js' });
  fixedService = adapter.service;
  app.use('/app', adapter);
  app.get('/app', (request, response) => response.type('html').send(PAGE));
});

try {
  const chromePage = await fixed.get('/app', { 'user-agent': CHROME });
  const ieMarkup = await (await fixed.get('/app', { 'user-agent': IE })).text();
  const src = srcOf(await chromePage.text());

  strictEqual(src, '/app/assets/js/polyfills.js', 'adapter-6 #1');
  strictEqual(srcOf(ieMarkup), src, 'adapter-6 #2');
  // the page no longer depends on who asks for it, so it says it varies by nothing of ours - and a
  // shared cache may keep one copy of it for every browser
  strictEqual(chromePage.headers.get('vary'), null, 'adapter-6 #3');
  strictEqual(chromePage.headers.get('content-length'), null, 'adapter-6 #4');

  // While a browser's bucket is cold, the fixed address can serve the same baseline to both.
  await fixedService.start().warmed;
  const chrome = await fixed.get(src, { 'user-agent': CHROME, 'accept-encoding': 'gzip' });
  const ie = await fixed.get(src, { 'user-agent': IE, 'accept-encoding': 'gzip' });

  strictEqual(chrome.status, 200, 'serve-4 #18');
  strictEqual(chrome.headers.get('cache-control'), 'private, no-cache, no-transform', 'serve-4 #19');
  strictEqual(chrome.headers.get('vary'), 'user-agent, accept-encoding', 'serve-4 #20');
  strictEqual(ie.status, 200, 'serve-4 #21');
  // one address, two browsers, two bundles
  notStrictEqual(chrome.headers.get('etag'), ie.headers.get('etag'), 'serve-3 #9');
  notStrictEqual((await chrome.arrayBuffer()).byteLength, (await ie.arrayBuffer()).byteLength, 'serve-3 #10');

  const again = await fixed.get(src, {
    'user-agent': CHROME,
    'accept-encoding': 'gzip',
    'if-none-match': chrome.headers.get('etag'),
  });

  strictEqual(again.status, 304, 'serve-3 #11');
  deepStrictEqual(fixed.reported, [], 'adapter-6 #5');
} finally {
  try {
    await fixed.close();
  } catch (error) {
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

// in the default mode nothing points at the fixed address, so nothing answers it: the path is the
// application's
const unfixed = await serve((app, middleware) => {
  app.use(middleware(EMPTY_BUNDLE_OPTIONS));
  app.get('/', (request, response) => response.type('html').send(PAGE));
});

try {
  const script = await unfixed.get('/__core-js/polyfills.js', { 'user-agent': CHROME });

  strictEqual(script.status, 404, 'adapter-6 #6');
  strictEqual(script.headers.get('cache-control'), null, 'adapter-6 #7');
} finally {
  try {
    await unfixed.close();
  } catch (error) {
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

// and the arrangement that reads right and is wrong: registered BEFORE `compression`, we are
// handed bytes that are already gzip. nothing can be inserted, and without the check the failure
// is completely silent - a site with no polyfills anywhere and no error to show for it
const backwards = await serve((app, middleware) => {
  app.use(middleware(EMPTY_BUNDLE_OPTIONS));
  app.use(compression());
  app.get('/', (request, response) => response.type('html').send(PAGE));
});

try {
  const page = await backwards.get('/', { 'user-agent': CHROME, 'accept-encoding': 'gzip' });
  const markup = await page.text();

  strictEqual(srcOf(markup), null, 'adapter-1 #3');
  strictEqual(backwards.reported.length, 1, 'adapter-1 #4');
  match(backwards.reported[0], /register this middleware AFTER `compression`/, 'adapter-1 #5');
  // and the page itself survives it: what the visitor gets is the page as it was written
  ok(markup.includes('<title>a page</title>'), 'adapter-1 #6');
} finally {
  try {
    await backwards.close();
  } catch (error) {
    console.warn(`could not close the test server: ${ error.message }`);
  }
}

// a baseline that could not be built takes the page out of OUR hands, not out of the visitor's:
// the response is served exactly as it would be without this middleware. driven directly, because
// a builder that fails is not something the suite can arrange
const reported = [];
const broken = createAdapter({
  config: { route: '/__core-js' },
  warn(condition) { reported.push(condition); return true; },
  start: () => ({ ready: Promise.reject(new Error('rolldown said no')) }),
  srcFor: () => { throw new Error('the tag must not be built at all'); },
  scriptTag: () => { throw new Error('the tag must not be built at all'); },
  async serve() { /* the bundle route is not what this case is about */ },
});

const untouched = {
  getHeader: () => 'text/html',
  removeHeader() { /* nothing is inserted, so nothing is removed */ },
  write: null,
  end: null,
};
const write = untouched.write = () => true;
const end = untouched.end = () => true;
let passed = false;

await broken({ headers: {}, path: '/', url: '/' }, untouched, () => { passed = true; });

strictEqual(passed, true, 'adapter-4 #1');
deepStrictEqual(reported, ['adapter:no-baseline'], 'adapter-4 #2');
// the response was left alone: nothing of ours is in the way of the application's own writes
strictEqual(untouched.write, write, 'adapter-4 #3');
strictEqual(untouched.end, end, 'adapter-4 #4');

// a document that was never declared as HTML: `res.writeHead` carries the type past `getHeader`,
// and a response sent with no type at all reads the same way from in here. Nothing is inserted -
// there is nothing to insert into as far as this code can tell - and without the notice the pages
// of a whole application go out with no polyfills and nothing anywhere says why. Driven directly,
// because `compression` copies what went through `writeHead` back into the headers, and the case
// only exists on a stack without it
const undeclared = [];
const bare = createAdapter({
  config: { route: '/__core-js' },
  warn(condition) { undeclared.push(condition); return true; },
  start: () => ({ ready: Promise.resolve() }),
  srcFor: () => '/__core-js/deadbeef.js',
  scriptTag: () => { throw new Error('nothing is declared HTML, so no tag is ever built'); },
  async serve() { /* the bundle route is not what this case is about */ },
});

const undeclaredResponse = { getHeader: () => undefined, write: () => true, end: () => true };

await bare({ headers: {}, path: '/', url: '/' }, undeclaredResponse, () => { /* the application answers */ });
undeclaredResponse.end(PAGE);

deepStrictEqual(undeclared, ['adapter:undeclared-html'], 'adapter-2 #14');

// and a body that does not begin like a document is exactly what an ordinary endpoint sends: the
// notice is about pages that will never get a tag, not about every response that is not HTML
const json = { getHeader: () => undefined, write: () => true, end: () => true };

await bare({ headers: {}, path: '/', url: '/' }, json, () => { /* the application answers */ });
json.end('{"ok":true}');

deepStrictEqual(undeclared, ['adapter:undeclared-html'], 'adapter-2 #15');

// Middleware keeps access to the original headers after the prefix is released.
{
  const request = { method: 'GET', path: '/', headers: { range: 'bytes=0-1' } };
  const response = new ServerResponse(request);
  response.write = () => true;
  response.setHeader('ETag', '"original"');
  await bare(request, response, () => { /* middleware wraps the response below */ });

  const calls = [];
  observeMethods(response, ['getHeader', 'setHeader'], calls);
  const capturedHeaders = request.headers;
  deepStrictEqual(structuredClone(capturedHeaders), { range: 'bytes=0-1' }, 'adapter-8 #5b');
  response.write('plain');
  calls.length = 0;
  response.setHeader('Content-Type', 'text/html');
  strictEqual(response.getHeader('ETag'), '"original"', 'adapter-8 #2');
  deepStrictEqual(request.headers, { range: 'bytes=0-1' }, 'adapter-8 #3');
  strictEqual(capturedHeaders['if-range'], undefined, 'adapter-8 #5a');
  deepStrictEqual(calls, [['setHeader', 'Content-Type', 'text/html'], ['getHeader', 'ETag']], 'adapter-8 #4');
}

// The downstream writer applies backpressure on the buffered prefix and accepts the next chunk.
for (const method of ['write', 'end']) {
  let contentType = 'text/html';
  const chunks = [];
  const completed = [];
  function accept(chunk, ...args) {
    chunks.push(chunk.toString());
    const onComplete = args.at(-1);
    if (typeof onComplete == 'function') setImmediate(onComplete);
    return chunks.length > 1;
  }
  const response = Object.assign(new ServerResponse({ method: 'GET' }), {
    getHeader: name => name === 'content-type' ? contentType : undefined,
    write: accept,
    end(...args) { setImmediate(args.at(-1)); },
  });
  await bare({ headers: {}, method: 'GET', path: '/' }, response, () => { /* the application writes below */ });
  response.write('first-', () => completed.push('first'));
  contentType = 'text/plain';
  const result = response[method]('last', 'utf8', () => completed.push('last'));
  await new Promise(resolve => setImmediate(resolve));
  strictEqual(chunks.join(''), 'first-last', 'adapter-3 #11');
  deepStrictEqual(completed, ['first', 'last'], 'adapter-7 #3');
  if (method === 'write') strictEqual(result, false, 'adapter-7 #4');
}

// Middleware with its own flush method still owns write completion.
{
  const failure = new Error('downstream write failed');
  const received = [];
  const response = new ServerResponse({ method: 'GET' });
  response.flush = response.flushHeaders;
  response.write = (chunk, onWrite) => {
    received.push(chunk.toString());
    if (onWrite) setImmediate(onWrite, failure);
    return false;
  };
  await bare({ headers: {}, method: 'GET', path: '/' }, response, () => { /* writes follow below */ });
  response.setHeader('content-type', 'text/html');
  const prefix = Buffer.from('a');
  let isWriting = true;
  const buffered = new Promise(resolve => {
    response.write(prefix, () => {
      prefix.fill(0);
      resolve(isWriting);
    });
  });
  isWriting = false;
  strictEqual(await buffered, false, 'adapter-7 #5');
  response.setHeader('content-type', 'text/plain');
  const errors = [];
  strictEqual(response.write('b', reason => errors.push(reason)), false, 'adapter-7 #6');
  await new Promise(resolve => setImmediate(resolve));
  deepStrictEqual(errors, [failure], 'adapter-7 #7');
  deepStrictEqual(received, ['a', 'b'], 'adapter-3 #22');
}

// Ending a buffered response leaves completion and the return value to the downstream end.
for (const args of [[], ['b'], ['b', 'utf8']]) {
  const response = new ServerResponse({ method: 'GET' });
  const chunks = [];
  const completed = [];
  const failure = new Error('downstream end failed');
  response.write = chunk => {
    chunks.push(chunk.toString());
    return true;
  };
  response.end = (...endArgs) => {
    setImmediate(endArgs.at(-1), failure);
    return response;
  };
  await bare({ headers: {}, method: 'GET', path: '/' }, response, () => { /* writes follow below */ });
  response.setHeader('content-type', 'text/html');
  response.write('a');
  response.setHeader('content-type', 'text/plain');
  const result = response.end(...args, reason => completed.push(reason));
  strictEqual(result, response, 'adapter-7 #8');
  deepStrictEqual(completed, [], 'adapter-7 #9');
  await new Promise(resolve => setImmediate(resolve));
  deepStrictEqual(completed, [failure], 'adapter-7 #10');
  strictEqual(chunks.join(''), args.length ? 'ab' : 'a', 'adapter-3 #26');
}

// and the same rule one step later: the baseline is ready, the interception is installed, and the
// tag fails while the application is writing. That throw would leave `res.write` itself throwing
// halfway through a response nobody else can finish - a page without polyfills is a page, a broken
// `res.write` is the site
const said = [];
const failing = createAdapter({
  config: { route: '/__core-js' },
  warn(condition) { said.push(condition); return true; },
  start: () => ({ ready: Promise.resolve(true) }),
  srcFor: () => { throw new Error('the plan is gone'); },
  scriptTag: () => { throw new Error('unreachable: the address is chosen first'); },
  async serve() { /* not this case */ },
});

const written = [];
const streaming = {
  getHeader: name => name === 'content-type' ? 'text/html; charset=utf-8' : undefined,
  removeHeader() { /* nothing was inserted */ },
  headersSent: false,
  write(chunk) { written.push(Buffer.from(chunk).toString('latin1')); return true; },
  end(chunk) { if (chunk !== undefined) written.push(Buffer.from(chunk).toString('latin1')); return true; },
};

await failing({ headers: {}, path: '/', url: '/' }, streaming, () => { /* the page is ours to serve */ });

const whole = '<!doctype html><html><head><meta charset="utf-8"><title>t</title></head><body>hi</body></html>';

streaming.write(whole);
streaming.end();

// the page came through whole, and untouched
strictEqual(written.join(''), whole, 'adapter-4 #5');
deepStrictEqual(said, ['adapter:tag-failed'], 'adapter-4 #6');

// nothing this middleware does leaves as a rejected promise. Express before 5 does not await what a
// middleware returns, so a rejection is nobody's: Node calls it unhandled and ends the process, and
// a disk that went away while serving one bundle takes the site with it
const failures = [];
const collapsing = createAdapter({
  config: { route: '/__core-js' },
  warn(condition) { failures.push(condition); return true; },
  start() { throw new Error('the plan never built'); },
  srcFor: () => '/__core-js/abc0000000000001.js',
  scriptTag: beginning => beginning,
  async serve() { throw new Error('the disk went away'); },
});

const forwarded = [];
const quiet = { getHeader: () => 'text/html', removeHeader() { /* nothing was inserted */ } };

// the page: served as it would be without this middleware, with nothing handed to the error chain
await collapsing({ headers: {}, path: '/', url: '/' }, quiet, error => forwarded.push(error));

deepStrictEqual(forwarded, [undefined], 'adapter-4 #7');

// the bundle route: somebody has to answer it, so the framework hears about the failure
const serving = createAdapter({
  config: { route: '/__core-js' },
  warn(condition) { failures.push(condition); return true; },
  start: () => ({ ready: Promise.resolve(true) }),
  srcFor: () => '/__core-js/abc0000000000001.js',
  scriptTag: beginning => beginning,
  async serve() { throw new Error('the disk went away'); },
});

await serving({ headers: {}, path: '/__core-js/abc0000000000001.js', url: '/__core-js/abc0000000000001.js' },
  quiet, error => forwarded.push(error));

strictEqual(forwarded.at(-1).message, 'the disk went away', 'adapter-4 #8');
deepStrictEqual(failures, ['adapter:failed', 'adapter:failed'], 'adapter-4 #9');

// the middleware carries the service it runs on: a status endpoint, a second router or a warm-up
// started by hand would otherwise have to build a second service, with a plan and a warm-up of its own
const carrier = polyfillService(BUNDLE_OPTIONS);

strictEqual(typeof carrier.service.chooseBundle({ 'user-agent': CHROME }), 'string', 'middleware exposes the service bundle selector');
strictEqual(carrier.service.urlOf(carrier.service.plan.baseline.bundleId),
  `/__core-js/${ carrier.service.plan.baseline.bundleId }.js`, 'adapter-5 #14');

const directory = await mkdtemp(join(tmpdir(), 'core-js-static-'));
await writeFile(join(directory, 'index.html'), PAGE);
await writeFile(join(directory, 'data.txt'), 'unchanged');
const compressedPage = await promisify(brotliCompress)(Buffer.from(PAGE));
await writeFile(join(directory, 'encoded.html'), compressedPage);
let writable;
const staticSite = await serve((app, middleware) => {
  const blocked = express.static(directory, {
    setHeaders(response) { response.setHeader('Content-Security-Policy', "script-src 'none'"); },
  });
  app.use('/blocked-source', blocked);
  const encodedFiles = express.static(directory, {
    setHeaders(response) { response.setHeader('Content-Encoding', 'br'); },
  });
  app.use('/encoded-source', encodedFiles);
  app.use('/source', express.static(directory));
  app.use(middleware(EMPTY_BUNDLE_OPTIONS));
  app.use('/encoded-static', encodedFiles);
  app.use('/blocked', (request, response, next) => {
    response.type('html');
    next();
  }, blocked);
  app.get('/compressed', (request, response) => {
    response.type('html').set('Content-Encoding', 'br').end(compressedPage);
  });
  app.get('/encoded-tail', (request, response) => response.send(compressedPage.subarray(8)));
  app.get('/encoded-document', (request, response) => {
    response.type('html').set('Content-Encoding', 'br').write(compressedPage.subarray(0, 8));
    response.send(compressedPage.subarray(8));
  });
  app.get('/partial', (request, response) => {
    response.status(206).type('html').set('Content-Range', `bytes 0-14/${ PAGE.length }`).end(PAGE.slice(0, 15));
  });
  app.get('/partial-stream', (request, response) => {
    response.type('html').write('<html>');
    response.status(206).set('Content-Range', 'bytes 0-11/50').set('ETag', '"part"').end('<head>');
  });
  app.get('/pooled', (request, response) => {
    const bytes = Buffer.alloc(256 * 1024, 'a');
    response.type('html');
    writable = response.write(bytes, () => bytes.fill(0));
    response.end();
  });
  app.use('/retyped', (request, response, next) => {
    response.type('html');
    response.type('text');
    next();
  }, express.static(directory));
  app.use(express.static(directory));
});
try {
  const compressed = await staticSite.get('/compressed', { 'accept-encoding': 'br' });
  strictEqual(await compressed.text(), PAGE, 'adapter-1 #7');

  const wildcardCondition = { 'if-none-match': '*', 'cache-control': 'max-age=0' };
  const native304 = await staticSite.get('/encoded-source/encoded.html', wildcardCondition);
  const encoded304 = await staticSite.get('/encoded-static/encoded.html', wildcardCondition);
  strictEqual(encoded304.status, 304, 'adapter-2 #86');
  for (const name of ['etag', 'last-modified', 'vary']) {
    strictEqual(encoded304.headers.get(name), native304.headers.get(name), `adapter-2 #87: ${ name }`);
  }

  const fragment = await staticSite.get('/encoded-tail');
  const fragmentTag = fragment.headers.get('etag');
  await fragment.arrayBuffer();
  ok(fragmentTag, 'adapter-2 #67');
  const encoded = await staticSite.get('/encoded-document', { 'if-none-match': fragmentTag, 'cache-control': 'max-age=0' });
  strictEqual(encoded.status, 304, 'adapter-2 #68');
  strictEqual(await encoded.text(), '', 'adapter-2 #69');
  const fullEncoded = await staticSite.get('/encoded-document');
  strictEqual(await fullEncoded.text(), PAGE, 'adapter-1 #12');

  const pooled = await staticSite.get('/pooled', {});
  ok((await pooled.text()).endsWith('a'.repeat(256 * 1024)), 'adapter-3 #5');
  strictEqual(writable, false, 'adapter-7 #11');

  // An explicitly partial upstream response cannot be edited in isolation.
  const partial = await staticSite.get('/partial', { range: 'bytes=0-14' });
  strictEqual(partial.status, 206, 'adapter-2 #24');
  strictEqual(await partial.text(), PAGE.slice(0, 15), 'adapter-2 #17');
  strictEqual(partial.headers.get('content-range'), `bytes 0-14/${ PAGE.length }`, 'adapter-2 #18');

  const partialStream = await staticSite.get('/partial-stream');
  strictEqual(partialStream.status, 206, 'adapter-2 #94');
  strictEqual(partialStream.headers.get('etag'), '"part"', 'adapter-2 #95');
  strictEqual(partialStream.headers.get('content-range'), 'bytes 0-11/50', 'adapter-2 #96');
  strictEqual(await partialStream.text(), '<html><head>', 'adapter-2 #97');

  const textRange = await staticSite.get('/data.txt', { range: 'bytes=0-3' });
  strictEqual(textRange.status, 206, 'adapter-2 #31');
  strictEqual(await textRange.text(), 'unch', 'adapter-2 #32');
  strictEqual(textRange.headers.get('content-range'), 'bytes 0-3/9', 'adapter-2 #33');

  // The file handler receives Range and If-Range after a content type change.
  const retypedRange = await staticSite.get('/retyped/data.txt', { range: 'bytes=0-3' });
  strictEqual(retypedRange.status, 206, 'adapter-2 #38');
  strictEqual(await retypedRange.text(), 'unch', 'adapter-2 #39');
  const staleRange = await staticSite.get('/retyped/data.txt', { range: 'bytes=0-3', 'if-range': '"stale"' });
  strictEqual(staleRange.status, 200, 'adapter-2 #40');
  strictEqual(await staleRange.text(), 'unchanged', 'adapter-2 #41');

  const full = await staticSite.get('/', {});
  const markup = await full.text();
  strictEqual(full.headers.get('last-modified'), null, 'adapter-2 #19');
  ok(srcOf(markup), 'adapter-2 #23');
  const source = await staticSite.get('/source/', {}, 'HEAD');
  const etag = source.headers.get('etag');
  ok(etag, 'adapter-2 #27');
  for (const [method, headers, status] of [
    ['GET', {}, 200],
    ['HEAD', {}, 200],
    ['GET', { 'if-none-match': etag }, 304],
    ['GET', { range: 'bytes=0-3' }, 206],
    ['GET', { range: 'bytes=0-3', 'if-range': '"stale"' }, 200],
  ]) {
    const requestHeaders = { ...headers, 'cache-control': 'max-age=0' };
    const control = await staticSite.get('/blocked-source/', requestHeaders, method);
    const adapted = await staticSite.get('/blocked/', requestHeaders, method);
    strictEqual(control.status, status, 'adapter-2 #76');
    strictEqual(adapted.status, status, 'adapter-2 #77');
    for (const name of ['content-range', 'content-length', 'etag', 'last-modified', 'accept-ranges', 'vary']) {
      strictEqual(adapted.headers.get(name), control.headers.get(name), `adapter-2 #78: ${ method } ${ name }`);
    }
    strictEqual(await adapted.text(), await control.text(), 'adapter-2 #79');
  }

  for (const [method, headers, status] of [
    ['HEAD', {}, 200],
    ['GET', { range: 'bytes=0-14' }, 206],
    ['GET', { range: 'bytes=0-14', 'if-range': etag }, 206],
    ['GET', { range: 'bytes=0-14', 'if-modified-since': source.headers.get('last-modified') }, 304],
    ['GET', { 'if-none-match': etag }, 304],
    ['GET', { 'if-none-match': '*' }, 304],
  ]) {
    const requestHeaders = { ...headers, 'cache-control': 'max-age=0' };
    const control = await staticSite.get('/source/', requestHeaders, method);
    const result = await staticSite.get('/', requestHeaders, method);
    strictEqual(result.status, status, 'adapter-2 #28');
    strictEqual(result.status, control.status, 'adapter-2 #34');
    for (const name of ['content-range', 'content-length', 'etag', 'last-modified', 'accept-ranges', 'vary']) {
      strictEqual(result.headers.get(name), control.headers.get(name), `adapter-2 #25: ${ method } ${ name }`);
    }
    strictEqual(await result.text(), await control.text(), 'adapter-2 #30');
  }
  const unsatisfiable = await staticSite.get('/', { range: `bytes=${ PAGE.length }-` });
  strictEqual(unsatisfiable.status, 416, 'adapter-2 #91');
  strictEqual(unsatisfiable.headers.get('content-range'), `bytes */${ PAGE.length }`, 'adapter-2 #92');
  strictEqual(srcOf(await unsatisfiable.text()), null, 'adapter-2 #93');
  const stale = await staticSite.get('/', { range: 'bytes=0-14', 'if-range': '"stale"' });
  strictEqual(stale.status, 200, 'adapter-2 #35');
  strictEqual(await stale.text(), markup, 'adapter-2 #36');
  const text = await staticSite.get('/data.txt', {});
  const date = text.headers.get('last-modified');
  ok(date, 'adapter-2 #20');
  const conditional = { 'if-modified-since': date, 'cache-control': 'max-age=0' };
  strictEqual((await staticSite.get('/data.txt', conditional)).status, 304, 'adapter-2 #21');
  const unchanged = await staticSite.get('/', { ...conditional, 'if-modified-since': source.headers.get('last-modified') });
  strictEqual(unchanged.status, 304, 'adapter-2 #22');
} finally {
  await staticSite.close();
  await rm(directory, { recursive: true, force: true });
}
