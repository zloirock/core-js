// An undecided selection keeps the prefixed Array receiver branch-local and preserves its
// observable member-read prefix on the selected arm; either arm supplies the Array.from polyfill.
export function read(flag) {
  const { from } = flag ? Array : ((globalThis.marker, globalThis.self).Array);
  return from;
}
