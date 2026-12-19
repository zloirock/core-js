// The native slot must not come from the constructor polyfill.
// The enabled read still needs its own polyfill.
export function read({
  groupBy: first,
  // core-js-disable-next-line
  groupBy: second,
} = Map) {
  return [first, second];
}
