import normalizeHeaders from './normalize-headers.js';
import varyBy from './vary.js';
import parseAcceptEncoding from '../domain/accept-encoding.js';
import readListHeader from '../domain/read-list-header.js';
import { ABSENT_ENCODING_PREFERENCE, CACHE_CONTROL, CONTENT_TYPE, ENCODING_PREFERENCE } from '../../config.js';

// Rank implicit identity below explicitly accepted encodings.
const IMPLICIT_IDENTITY = 0.0001;

export function negotiate(header, stored) {
  return selectEncoding(parseAcceptEncoding(header), stored);
}

function selectEncoding(quality, stored) {
  // Use a fallback encoding when the header exceeds the parsing limit.
  if (quality === null && stored.includes('identity')) return 'identity';

  if (!quality) {
    const order = quality === undefined ? ABSENT_ENCODING_PREFERENCE : ENCODING_PREFERENCE;
    return order.find(it => stored.includes(it)) ?? null;
  }

  let chosen = null;
  let best = 0;

  for (const encoding of ENCODING_PREFERENCE) {
    if (!stored.includes(encoding)) continue;

    const q = quality.get(encoding)
      ?? (encoding === 'gzip' ? quality.get('x-gzip') : undefined)
      ?? quality.get('*')
      ?? (encoding === 'identity' ? IMPLICIT_IDENTITY : 0);

    if (q > best) {
      best = q;
      chosen = encoding;
    }
  }

  return chosen;
}

export default function createServe({ getBundle, encodings, baselineId, warn }) {
  return async function serve({ headers: requestHeaders, method }, response, bundleId) {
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

      // A relative location works under any mount path.
      response.setHeader('location', `${ baselineId }.js`);
      return end(response, 302);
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
    const acceptedEncodings = parseAcceptEncoding(headers['accept-encoding']);
    const encoding = selectEncoding(acceptedEncodings, encodings);

    if (encoding === null) return end(response, 406);

    let bundleId = chooseBundle(headers, acceptedEncodings ?? null);
    let bundle = await getBundle(bundleId);

    if (bundle.state !== 'ready' && bundleId !== baselineId) {
      bundleId = baselineId;
      bundle = await getBundle(bundleId);
    }

    if (bundle.state !== 'ready') {
      warn('serve:cold-baseline', 'the baseline bundle is missing while requests are being served');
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
  if (isMatch && method !== 'GET' && method !== 'HEAD') return end(response, 412);

  response.setHeader('etag', etag);
  if (isMatch) return end(response, 304);

  response.setHeader('content-type', CONTENT_TYPE);
  response.setHeader('x-content-type-options', 'nosniff');
  if (encoding === 'identity') response.removeHeader?.('content-encoding');
  else response.setHeader('content-encoding', encoding);

  clearFraming(response);
  response.statusCode = 200;
  response.setHeader('content-length', bytes.length);
  if (method === 'HEAD') response.end();
  else response.end(new Uint8Array(bytes));
}

function matches(header, etag) {
  const value = readListHeader(header);
  if (!value) return false;
  if (value.trim() === '*') return true;

  return value.split(',').some(candidate => candidate.trim().replace(/^W\//, '') === etag);
}

function clearFraming(response) {
  response.removeHeader?.('transfer-encoding');
  response.removeHeader?.('trailer');
}

function end(response, status) {
  clearFraming(response);
  response.statusCode = status;
  // The selected bundle sets its own policy, and a 304 must repeat it.
  response.removeHeader?.('content-encoding');
  response.removeHeader?.('content-type');
  if (status === 304) response.removeHeader?.('content-length');
  else {
    response.removeHeader?.('etag');
    response.setHeader('content-length', 0);
    response.setHeader('cache-control', 'private, no-store');
  }
  response.end();
}
