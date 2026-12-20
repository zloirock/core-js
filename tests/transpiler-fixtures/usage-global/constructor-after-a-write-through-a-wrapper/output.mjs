import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// A wrapper can replace Object through its parameter.
// The subsequent read can still need Object.values.
export function read(key) {
  function make() {
    return {
      values() {
        return [99];
      }
    };
  }
  (function (root, factory) {
    root[key] = factory();
  })(globalThis, make);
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