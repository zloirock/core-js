// A namespace-local class does not shadow `WeakSet` outside the namespace, while a nested-block
// `var WeakSet` hoisted in `viaNamespace` still shadows the global inside that function.
namespace Outer {
  class WeakSet {}
}
function viaNamespace() {
  { var WeakSet = globalThis.WeakMap; }
  return new WeakSet();
}
export const n = viaNamespace();
