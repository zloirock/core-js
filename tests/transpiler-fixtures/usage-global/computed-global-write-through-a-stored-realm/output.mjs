import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// The wrapper can replace Object through the stored global object.
// A different key leaves the read dependent on Object.values.
export function read(key) {
  const box = {
    root: globalThis
  };
  (function (root) {
    root[key] = {
      values() {
        return [99];
      }
    };
  })(box.root);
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