import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.apply";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Reflect.apply passes the first element of the list to the selected installer.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
function install(root, lib) {
  Reflect.apply(Object.assign || copy, Object, [root || {}, lib]);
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