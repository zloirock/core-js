import normalizeHeaders from './normalize-headers.js';
import varyBy from './vary.js';
import parseAcceptEncoding from '../domain/accept-encoding.js';
import readListHeader from '../domain/read-list-header.js';
import { CACHE_CONTROL, CONTENT_TYPE, ENCODING_PREFERENCE } from '../../config.js';

// the encoding to answer with, or `null` when the client has refused everything we hold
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

// the uncompressed representation is acceptable by default - only `identity;q=0` or `*;q=0` refuses
// it - but ranked LAST: read as a full q=1 it would beat every coding the client asked for with a
// q of its own
const IMPLICIT_IDENTITY = 0.0001;

function rankFrom({ quality, wildcard }) {
  return function rank(encoding) {
    return quality.get(encoding) ?? wildcard ?? (encoding === 'identity' ? IMPLICIT_IDENTITY : 0);
  };
}

// one handler: the bundle under an identifier. where the identifier came from it does not know -
// the adapter wrote it into the tag
export default function createServe({ getBundle, encodings, baselineId, urlOf, warn }) {
  return async function serve({ headers: requestHeaders, method, baseUrl }, response, bundleId) {
    const headers = normalizeHeaders(requestHeaders);
    const bundle = await getBundle(bundleId);
    const available = bundle.state === 'ready' ? bundle.representations.keys().toArray() : encodings;
    const encoding = negotiate(headers['accept-encoding'], available);

    // a client that has refused everything we hold, `*;q=0` and all. a degenerate case and a
    // client-side mistake: an ordinary proxy asking for `identity` is served the uncompressed copy
    if (encoding === null) return end(response, 406);

    // an unknown identifier is a 404 and nothing else - no building, no searching. otherwise the
    // path is an amplifier: a cheap request against expensive work
    if (bundle.state === 'unknown') return end(response, 404);

    if (bundle.state === 'cold') {
      // the baseline is waited for before the first request is taken, so it is never cold here -
      // and if it somehow were, redirecting to it would send the client round in a circle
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

// the other handler: one address for every browser, the bundle chosen when the script is asked
// for. what sits behind it changes with the browser, the warm-up and the deploy
export function createServeScript({ getBundle, encodings, baselineId, chooseBundle, generation, warn }) {
  return async function serveScript({ headers: requestHeaders, method }, response) {
    const headers = normalizeHeaders(requestHeaders);
    const encoding = negotiate(headers['accept-encoding'], encodings);

    if (encoding === null) return end(response, 406);

    let bundleId = chooseBundle(headers);
    let bundle = await getBundle(bundleId);

    // a bucket still warming is the baseline's bytes under this same address: the address promises
    // no particular bundle, so there is nothing to redirect to
    if (bundle.state !== 'ready' && bundleId !== baselineId) {
      bundleId = baselineId;
      bundle = await getBundle(bundleId);
    }

    if (bundle.state !== 'ready') {
      warn('serve:cold-baseline', 'the baseline bundle is missing while requests are being served');
      // a 404 here is a statement about the address a cache may keep; this is a statement about the
      // moment, and nothing keeps it
      response.setHeader('cache-control', 'no-store');
      return end(response, 503);
    }

    // the browser may keep the bytes but has to ask before using them again, and a shared cache
    // keeps nothing: the answer depends on who is asking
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
