import { MIMEType } from 'node:util';
import { scriptPolicy } from '../../script-tag.js';
import varyBy from '../../vary.js';

const UTF16_CHARSETS = new Set([
  'utf-16',
  'utf-16be',
  'utf-16le',
  'utf16',
  'utf16be',
  'utf16le',
  'unicode',
  'unicodefeff',
  'unicodefffe',
  'ucs-2',
  'csunicode',
  'iso-10646-ucs-2',
]);

export function isHTML(response) {
  const type = response.getHeader('content-type');
  return typeof type == 'string' && type.split(';', 1)[0].trim().toLowerCase() === 'text/html';
}

export function hasUTF16Charset(response) {
  const type = response.getHeader('content-type');
  if (!type.includes(';')) return false;
  const charset = new MIMEType(type).params.get('charset');
  return UTF16_CHARSETS.has(charset?.trim().toLowerCase());
}

export function isEncoded(response) {
  const encoding = response.getHeader('content-encoding');
  return Boolean(encoding) && String(encoding).trim().toLowerCase() !== 'identity';
}

export function requiresOriginalBody(response) {
  if (response.statusCode === 206 || response.getHeader('content-range') !== undefined) return true;
  const trailer = response.getHeader('trailer');
  return trailer !== undefined && /(?:^|,)\s*(?:content-digest|etag|repr-digest)\s*(?:,|$)/i.test(String(trailer));
}

export function removeBodyHeaders(response) {
  response.removeHeader('content-length');
  response.removeHeader('etag');
  response.removeHeader('content-digest');
  response.removeHeader('repr-digest');
  response.removeHeader('last-modified');
  response.removeHeader('accept-ranges');
}

export function allowsDocumentScript(response) {
  const csp = response.getHeader('content-security-policy');
  return !csp || scriptPolicy(csp) !== null;
}

export function varyDocument(response, delivery) {
  if (delivery === 'fixed') return;
  varyBy(response, 'user-agent');
  varyBy(response, 'accept-encoding');
}

export function discardFragmentHeaders(response, byteLength) {
  const length = response.getHeader('content-length');
  if (byteLength !== undefined && (length === undefined || Number(length) === byteLength)) return;
  // A buffered prefix makes headers computed from the final chunk ambiguous.
  response.removeHeader('content-length');
  response.removeHeader('etag');
  response.removeHeader('content-digest');
  response.removeHeader('repr-digest');
}
