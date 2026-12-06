import _globalThis from "@core-js/pure/actual/global-this";
import _structuredClone from "@core-js/pure/actual/structured-clone";
// The structuredClone import makes the JSON fallback dead. IE 11 supplies setImmediate, so its check stays.
export function copy(value) {
  return _structuredClone(value);
}
export function defer(callback) {
  return typeof _globalThis.setImmediate === 'function' ? _globalThis.setImmediate(callback) : setTimeout(callback, 0);
}