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
  await response.arrayBuffer();
  signal.throwIfAborted();
  if (response.status !== expectedStatus) throw new Error(`${ path } returned ${ response.status }, expected ${ expectedStatus }`);
  return response;
}

export function collectRequestFixtures(url, mode, signal = new AbortController().signal) {
  // Alternate releases from the first request, even in a short publication window.
  const requests = mode === 'releases'
    ? clientHeaders.flatMap(headers => releaseNames.map(id => fetchScriptFixture(url, releasePath(id), headers, signal, id)))
    : clientHeaders.map(headers => fetchScriptFixture(url, '/polyfills.js', headers, signal));
  return Promise.all(requests);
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
