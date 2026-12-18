import { releaseNames, releasePath } from './config.mjs';
import userAgents from '../user-agents.json' with { type: 'json' };

// Node's fetch prefers no_proxy over NO_PROXY when both are set.
export function bypassLoopbackProxy(env) {
  const exclusions = env.no_proxy ?? env.NO_PROXY;
  if (exclusions === '*' || exclusions?.split(/[\s,]+/).includes('127.0.0.1')) return;
  env.no_proxy = exclusions ? `${ exclusions },127.0.0.1` : '127.0.0.1';
}

function userAgentFor(browser) {
  return userAgents.find(it => it.browser === browser).userAgent;
}

const fixedScriptPath = '/__core-js/polyfills.js';
const clientHeaders = [
  [userAgentFor('Windows Chrome'), 'gzip, deflate, br, zstd'],
  [userAgentFor('Android Chrome'), 'gzip, deflate, br, zstd'],
  [userAgentFor('iPhone Safari'), 'gzip, deflate, br'],
  [userAgentFor('iPhone Firefox (FxiOS)'), 'gzip, deflate, br'],
  [userAgentFor('iPhone Firefox (FxiOS)'), 'gzip, deflate, br, zstd'],
  [userAgentFor('Windows IE 11'), 'gzip, deflate'],
  ['core-js-load-test', 'identity'],
].map(([userAgent, encoding]) => ({ 'User-Agent': userAgent, 'Accept-Encoding': encoding }));

export async function fetchWithStatus(url, path, headers, expectedStatus, signal) {
  signal.throwIfAborted();
  const timeout = AbortSignal.timeout(5000);
  const response = await fetch(url + path, { headers, redirect: 'manual', signal: AbortSignal.any([signal, timeout]) });
  const body = await response.text();
  signal.throwIfAborted();
  if (response.status !== expectedStatus) throw new Error(`${ path } returned ${ response.status }, expected ${ expectedStatus }`);
  return { headers: response.headers, body };
}

export async function collectRequestFixtures(url, mode, steps, signal = new AbortController().signal) {
  if (mode === 'releases') {
    // Alternate releases from the first request, even in a short publication window.
    const requests = clientHeaders.flatMap(headers => releaseNames.map(id => fetchScriptFixture(url, releasePath(id), headers, signal, id)));
    return { cases: await Promise.all(requests) };
  }

  const includeHtml = steps.some(({ scenario }) => scenario.startsWith('html'));
  // Only bundle URLs need a page request when benchmarking scripts alone.
  if (!includeHtml && mode !== 'express-bundle') {
    const path = mode === 'container' ? '/polyfills.js' : fixedScriptPath;
    return { cases: await Promise.all(clientHeaders.map(headers => fetchScriptFixture(url, path, headers, signal))) };
  }

  const pages = await Promise.all(clientHeaders.map((headers, i) => fetchPageFixtures(url, mode, headers, i, includeHtml, signal)));
  const fixtures = {};
  if (includeHtml) {
    fixtures.html = pages.map(page => page.adapted);
    fixtures['html-control'] = pages.map(page => page.control);
  }
  if (steps.some(({ scenario }) => !scenario.startsWith('html'))) {
    fixtures.cases = await Promise.all(pages.map(({ path }, i) => fetchScriptFixture(url, path, clientHeaders[i], signal)));
  }
  return fixtures;
}

async function fetchScriptFixture(url, path, headers, signal, release) {
  const response = await fetchWithStatus(url, path, headers, 200, signal);
  const etag = response.headers.get('etag');
  const contentEncoding = response.headers.get('content-encoding');
  const contentLength = response.headers.get('content-length');
  if (!/^\d+$/.test(contentLength) || !Number.isSafeInteger(+contentLength)) throw new Error(`Invalid Content-Length for ${ path }`);
  if (!etag || contentEncoding !== (headers['Accept-Encoding'] === 'identity' ? null : 'gzip')) {
    throw new Error(`Unexpected ETag or encoding for ${ path }`);
  }
  return { headers, path, release, etag, contentEncoding, bytes: +contentLength };
}

async function fetchPageFixtures(url, mode, headers, index, includeHtml, signal) {
  const page = index % 2 ? '/stream' : '/';
  const { body } = await fetchWithStatus(url, page, headers, 200, signal);
  const path = body.match(/<script src="(?<src>\/__core-js\/(?:[\da-f]+|polyfills)\.js)">/)?.groups.src;
  if (!path || (path === fixedScriptPath) !== (mode === 'express-fixed')) throw new Error(`Unexpected script on ${ page }`);
  if (!includeHtml) return { path };

  const control = index % 2 ? '/control/stream' : '/control';
  const controlPage = await fetchWithStatus(url, control, headers, 200, signal);
  if (controlPage.body.includes('/__core-js/')) throw new Error('Control page uses the adapter');
  return { path, adapted: { path: page, headers, body }, control: { path: control, headers, body: controlPage.body } };
}
