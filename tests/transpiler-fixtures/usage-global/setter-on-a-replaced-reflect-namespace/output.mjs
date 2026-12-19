import "core-js/modules/es.object.group-by";
import "core-js/modules/es.global-this";
import "core-js/modules/web.dom-collections.iterator";
// The assigned namespace supplies its own setter for a conditional target.
Reflect = {
  set(target, key, value) {
    target[key] = value;
    return true;
  }
};
function install(root, lib) {
  Reflect.set(root || {}, 'Object', lib);
}
install(globalThis, {
  groupBy: () => 'user'
});
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);