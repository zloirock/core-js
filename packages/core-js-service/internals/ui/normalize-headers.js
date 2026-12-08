export default function normalizeHeaders(headers) {
  const normalized = Object.create(null);
  for (const name of Object.keys(headers ?? {})) {
    normalized[name.toLowerCase()] = headers[name];
  }
  return normalized;
}
