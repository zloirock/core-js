import normalizeHeaders from './normalize-headers.js';
import varyBy from './vary.js';
import parseAcceptEncoding from '../domain/accept-encoding.js';
import readListHeader from '../domain/read-list-header.js';
import { CACHE_CONTROL, CONTENT_TYPE, ENCODING_PREFERENCE } from '../../config.js';

export function negotiate(header, stored) {
  const value = readListHeader(header);
  // Use a fallback encoding when the header exceeds the parsing limit.
  if (value === null) {
    return stored.includes('identity') ? 'identity' : ENCODING_PREFERENCE.find(it => stored.includes(it)) ?? null;
  }

  // RFC 9110 permits any available coding when Accept-Encoding is absent.
  const rank = value === undefined ? () => 1 : rankFrom(parseAcceptEncoding(value));
  let chosen = null;
  let best = 0;

  for (const encoding of ENCODING_PREFERENCE) {
    if (!stored.includes(encoding)) continue;

    const q = rank(encoding);

    if (q > best) {
      best = q;
      chosen = encoding;
    }
  }

  return chosen;
}

// Rank implicit identity below explicitly accepted encodings.
const IMPLICIT_IDENTITY = 0.0001;

function rankFrom({ quality, wildcard }) {
  return function rank(encoding) {
    return quality.get(encoding) ?? wildcard ?? (encoding === 'identity' ? IMPLICIT_IDENTITY : 0);
  };
}

export default function createServe({ getBundle, encodings, baselineId, urlOf, warn }) {
  return async function serve({ headers: requestHeaders, method, baseUrl }, response, bundleId) {
    const headers = normalizeHeaders(requestHeaders);
    const bundle = await getBundle(bundleId);
    const available = bundle.state === 'ready' ? bundle.representations.keys().toArray() : encodings;
    const encoding = negotiate(headers['accept-encoding'], available);

    if (encoding === null) return end(response, 406);

    // A request for an unknown ID must not trigger a build.
    if (bundle.state === 'unknown') return end(response, 404);

    if (bundle.state === 'cold') {
      // A missing baseline must not redirect to itself.
      if (bundleId === baselineId) {
        warn('serve:cold-baseline', 'the baseline bundle is missing while requests are being served');
        return end(response, 404);
      }

      response.statusCode = 302;
      // Preserve the Express mount path in the redirect.
      response.setHeader('location', `${ baseUrl ?? '' }${ urlOf(baselineId) }`);
      // Keep the redirect out of caches so later requests can use the warmed bundle.
      response.setHeader('cache-control', 'no-store');
      return end(response);
    }

    response.setHeader('cache-control', CACHE_CONTROL);
    // A client can reject even the only stored encoding.
    varyBy(response, 'accept-encoding');
    send({ method, headers }, response, bundle.representations.get(encoding), encoding, bundleId);
  };
}

export function createServeScript({ getBundle, encodings, baselineId, chooseBundle, generation, warn }) {
  return async function serveScript({ headers: requestHeaders, method }, response) {
    const headers = normalizeHeaders(requestHeaders);
    const encoding = negotiate(headers['accept-encoding'], encodings);

    if (encoding === null) return end(response, 406);

    let bundleId = chooseBundle(headers);
    let bundle = await getBundle(bundleId);

    if (bundle.state !== 'ready' && bundleId !== baselineId) {
      bundleId = baselineId;
      bundle = await getBundle(bundleId);
    }

    if (bundle.state !== 'ready') {
      warn('serve:cold-baseline', 'the baseline bundle is missing while requests are being served');
      response.setHeader('cache-control', 'no-store');
      return end(response, 503);
    }

    response.setHeader('cache-control', 'private, no-cache, no-transform');
    varyBy(response, 'user-agent');
    varyBy(response, 'accept-encoding');
    send({ method, headers }, response, bundle.representations.get(encoding), encoding, `${ generation }-${ bundleId }`);
  };
}

function send({ method = 'GET', headers }, response, { bytes, digest }, encoding, etagPrefix) {
  const etag = `"${ etagPrefix }-${ encoding }-${ digest }"`;
  const isMatch = matches(headers['if-none-match'], etag);
  if (isMatch && method !== 'GET' && method !== 'HEAD') {
    response.setHeader('cache-control', 'no-store');
    return end(response, 412);
  }

  response.setHeader('content-type', CONTENT_TYPE);
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('etag', etag);

  if (encoding !== 'identity') response.setHeader('content-encoding', encoding);

  if (isMatch) return end(response, 304);

  response.statusCode = 200;
  response.setHeader('content-length', bytes.length);
  response.end(method === 'HEAD' ? undefined : bytes);
}

function matches(header, etag) {
  const value = readListHeader(header);
  if (!value) return false;
  if (value.trim() === '*') return true;

  return value.split(',').some(candidate => candidate.trim().replace(/^W\//, '') === etag);
}

function end(response, status) {
  if (status !== undefined) response.statusCode = status;
  response.end();
}
