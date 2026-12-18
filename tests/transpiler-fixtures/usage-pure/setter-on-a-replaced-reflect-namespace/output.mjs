import _globalThis from "@core-js/pure/actual/global-this";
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
install(_globalThis, {
  groupBy: () => 'user'
});
let O;
try {
  ({
    Object: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);