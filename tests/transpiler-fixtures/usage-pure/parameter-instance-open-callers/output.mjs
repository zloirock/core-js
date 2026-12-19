// An open caller set (`export`) refuses caller-side mirrors even for a known array argument when
// body extraction is declined by a non-literal leaf default (`at = fallback`).
export function read({
  at = fallback,
  flat
}) {
  return [at, flat];
}
read([1, 2]);