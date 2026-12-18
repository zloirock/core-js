import { once } from 'node:events';
import express from 'express';
import polyfillService from '@core-js/service/express';

const { DELIVERY, HOST, PORT, CORE_JS_CACHE_DIR, CORE_JS_MANIFEST_PATH } = process.env;
const { default: { modules: scope } } = await import(CORE_JS_MANIFEST_PATH, { with: { type: 'json' } });
const polyfills = polyfillService({ scope, delivery: DELIVERY, directory: CORE_JS_CACHE_DIR,
  ignoreBrowserslistConfig: true });
const app = express();
const pageStart = '<!doctype html><html><head><meta charset="utf-8"><title>Load test</title></head><body>';
const content = '<p>Polyfill service load test fixture.</p>'.repeat(200);
const pageEnd = '<script src="/app.js"></script></body></html>';
const status = { state: 'started', baselineReady: false, fullyWarmed: false };

app.get('/status', (request, response) => response.json(status));

function sendPage(request, response) {
  response.type('html').end(pageStart + content + pageEnd);
}

function streamPage(request, response) {
  response.type('html');
  response.write(pageStart);
  response.write(content);
  response.end(pageEnd);
}

// Keep the same page handlers and client headers on both sides of the adapter.
app.get('/control', sendPage);
app.get('/control/stream', streamPage);
app.use(polyfills);
app.get('/', sendPage);
app.get('/stream', streamPage);

const server = app.listen(+PORT, HOST ?? '127.0.0.1');
process.once('SIGTERM', () => server.close());
await once(server, 'listening');

const { ready, warmed } = polyfills.service.start();
try {
  await ready;
  Object.assign(status, { state: 'ready', baselineReady: true });
  const { failed } = await warmed;
  status.fullyWarmed = failed.length === 0;
  if (failed.length) status.state = 'error';
} catch {
  status.state = 'error';
}
