// Unserved slots keep their native read; `optional` uses `Object.entries` so `optedOut`'s disabled
// `Array.of` stays absent from the import set and proves `core-js-disable-next-line` took effect.
export function optional({ [(effect(), 'entries')]: entries, length } = globalThis.window?.self.Object) {
  return [entries, length];
}
export function optedOut({
  from,
  // core-js-disable-next-line
  of,
} = Array) {
  return [from, of];
}
// The instance dispatcher and the retained length share one evaluated array.
const key = 'length';
export function instance({ at, [key]: length } = [7]) {
  return [at, length];
}
