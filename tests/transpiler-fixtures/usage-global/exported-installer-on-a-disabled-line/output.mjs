import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// Disabling injection for the call still leaves its write visible
// to the later read of Object.values.
export function install(root, lib) {
  root.Object = lib;
}
// core-js-disable-next-line
install(globalThis, {
  values: () => [99]
});
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.values({
  a: 7
});