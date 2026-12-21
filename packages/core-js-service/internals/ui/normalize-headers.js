export default function normalizeHeaders(headers) {
  const normalized = Object.create(null);
  if (headers !== null && headers !== undefined) {
    for (const [name, value] of Object.entries(headers)) {
      normalized[name.toLowerCase()] = value;
    }
  }
  return normalized;
}
