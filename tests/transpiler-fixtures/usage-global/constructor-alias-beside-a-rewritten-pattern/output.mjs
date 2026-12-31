import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// Splitting the declaration at JSON.parse must leave the capture of Array in place.
// The build must succeed and supply Array.from for the saved constructor even if
// another call replaces the global before read runs.
const {
    parse
  } = JSON,
  S = Array;
export function read(x) {
  return S.from(x);
}
export function patch(v) {
  globalThis.Array = v;
}
export { parse };