import readListHeader from './read-list-header.js';

export default function parseAcceptEncoding(header) {
  const value = readListHeader(header);
  if (typeof value != 'string') return value;

  const quality = new Map();

  for (const part of value.split(',')) {
    const [name, ...parameters] = part.split(';');
    const encoding = name.trim().toLowerCase();

    if (!encoding) continue;

    let q = 1;

    for (const parameter of parameters) {
      const match = /^\s*q=(?<q>[\d.]+)/i.exec(parameter);
      if (match) q = Number.parseFloat(match.groups.q);
    }

    if (Number.isNaN(q)) q = 1;

    if (!quality.has(encoding)) quality.set(encoding, q);
  }

  return quality;
}
