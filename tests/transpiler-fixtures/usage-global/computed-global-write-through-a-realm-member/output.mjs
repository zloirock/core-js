import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// The wrapper can replace Object through window. Another key leaves
// the original Object in place, so the read still needs Object.values.
export function read(key) {
  (function (root) {
    root[key] = {
      values() {
        return [99];
      }
    };
  })(globalThis.window);
  let O;
  try {
    ({
      Object: O
    } = globalThis);
  } finally {}
  return O.values({
    x: 7
  });
}