export default function varyBy(response, field) {
  const named = String(response.getHeader('vary') ?? '').split(',').map(token => token.trim().toLowerCase()).filter(Boolean);

  // `*` already covers this field.
  if (named.includes('*') || named.includes(field)) return;

  response.setHeader('vary', [...named, field].join(', '));
}
