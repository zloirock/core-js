import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-exception.constructor";
import "core-js/modules/web.dom-exception.to-string-tag";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.structured-clone";
// Install structuredClone and keep the runtime tests. The dead fallbacks need neither stringify nor queueMicrotask.
export function copy(value) {
  return typeof globalThis.structuredClone === 'function' ? globalThis.structuredClone(value) : JSON.parse(JSON.stringify(value));
}
export function defer(callback) {
  return typeof globalThis.setImmediate === 'function' ? globalThis.setImmediate(callback) : queueMicrotask(callback);
}