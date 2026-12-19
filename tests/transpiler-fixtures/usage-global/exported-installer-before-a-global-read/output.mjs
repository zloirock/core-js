import "core-js/modules/es.object.group-by";
// A visible call to an exported installer can replace Object.
// Do not substitute the original constructor's method after the call.
export function install(root, lib) {
  root.Object = lib;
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