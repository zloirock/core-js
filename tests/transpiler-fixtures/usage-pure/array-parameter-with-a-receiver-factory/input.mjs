// Moving this array parameter would still serve only the fallback.
// Keep the original binding and avoid an extra local declaration.
export function read([{ data: { find } = load() }]) {
  return find;
}
