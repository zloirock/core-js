import "core-js/modules/es.reflect.apply";
import "core-js/modules/es.reflect.construct";
import "core-js/modules/es.array.at";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// The patched methods need no fallback table. The native Object.create check keeps its fallback.
export const create = typeof Object.create === 'function' ? Object.create : creationFallbacks.at(0);
export function operations(loadFallbacks) {
  return typeof JSON.parse === 'function' && typeof Reflect.apply === 'function' && typeof Reflect.construct === 'function' ? {
    parse: JSON.parse,
    apply: Reflect.apply,
    construct: Reflect.construct
  } : Object.fromEntries(loadFallbacks());
}