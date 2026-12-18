import "core-js/modules/es.object.group-by";
// The local caller supplies the global object through a parameter slot.
export function install({
  root,
  lib
}) {
  root.Object = lib;
}
install({
  root: globalThis,
  lib: {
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