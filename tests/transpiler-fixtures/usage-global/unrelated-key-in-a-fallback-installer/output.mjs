import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Writing an unrelated key must leave the polyfill for Array.from available.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
const assign = Object.assign || copy;
function install(root) {
  assign(root || {}, {
    hello: 1
  });
}
install(globalThis);
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.from([7]);