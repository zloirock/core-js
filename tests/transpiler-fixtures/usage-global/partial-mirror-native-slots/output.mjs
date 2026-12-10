import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.self";
// Unserved slots keep their native read; `optional` uses `Object.entries` so `optedOut`'s disabled
// `Array.of` stays absent from the import set and proves `core-js-disable-next-line` took effect.
export function optional({
  [(effect(), 'entries')]: entries,
  length
} = globalThis.window?.self.Object) {
  return [entries, length];
}
export function optedOut({
  from,
  // core-js-disable-next-line
  of
} = Array) {
  return [from, of];
}
// The instance dispatcher and the retained length share one evaluated array.
const key = 'length';
export function instance({
  at,
  [key]: length
} = [7]) {
  return [at, length];
}