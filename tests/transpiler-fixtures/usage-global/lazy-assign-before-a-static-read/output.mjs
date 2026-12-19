import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// A cached installer can replace the constructor before the pattern reads it.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
let assign;
function install(root, lib) {
  (assign ||= Object.assign || copy)(root || {}, lib);
}
install(globalThis, {
  Array: {
    from: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.from([7]);