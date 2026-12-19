import "core-js/modules/es.object.group-by";
import "core-js/modules/es.global-this";
import "core-js/modules/web.dom-collections.iterator";
// The installer can replace Object. The later call to O.groupBy still
// requests the Object.groupBy polyfill on this target.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
const assign = globalThis.Object.assign || copy;
function install(root, lib) {
  assign(root || {}, lib);
}
install(globalThis, {
  Object: {
    groupBy: () => 'user'
  }
});
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);