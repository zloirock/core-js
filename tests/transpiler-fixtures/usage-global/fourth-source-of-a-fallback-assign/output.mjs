import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The fourth argument to Object.assign is a source. Copy it by index
// so only the final read requests Array.from.
function copy(target, ...sources) {
  for (let i = 0; i < sources.length; i++) {
    const source = sources[i];
    for (const key in source) target[key] = source[key];
  }
  return target;
}
const assign = Object.assign || copy;
function install(root) {
  assign({}, {}, {}, root);
}
install(globalThis);
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.from([7]);