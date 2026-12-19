import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Conditional reassignment of a callee returning `globalThis` keeps the initial arm reachable:
// `usage-global` still injects `es.array.from` even when the conditional branch returns a custom object.
function f(c) {
  let g = () => globalThis;
  if (c) {
    g = () => ({
      Array: custom
    });
  }
  return g().Array.from([1, 2, 3]);
}