import { HEADER_LIMIT } from '../../config.js';

// An absent field is undefined. A field over the limit is null.
export default function readListHeader(header) {
  if (typeof header == 'string') return header.length > HEADER_LIMIT ? null : header;
  if (!Array.isArray(header) || !header.length) return undefined;

  let length = (header.length - 1) * 2; // ", " between field lines
  for (const value of header) {
    if (typeof value != 'string') return undefined;
    length += value.length;
    if (length > HEADER_LIMIT) return null;
  }
  return header.join(', ');
}
