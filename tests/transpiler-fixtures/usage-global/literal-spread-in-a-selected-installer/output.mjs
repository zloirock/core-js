import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The spread supplies both arguments and already requests Array.from.
// Reading Array.of must add a separate module.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
function install(root, lib) {
  (Object.assign || copy)(...[root || {}, lib]);
}
install(globalThis, {
  Array: {
    of: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.of(7);