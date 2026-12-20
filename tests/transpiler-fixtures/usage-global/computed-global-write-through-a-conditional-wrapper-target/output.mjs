import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// A wrapper publishes its exports on either a local object or the
// global object. A published Object can supply its own values method.
export function read(key) {
  (function (root, factory) {
    const api = factory();
    for (const i in api) (typeof exports === 'object' ? exports : root)[i] = api[i];
  })(globalThis, () => ({
    [key]: {
      values() {
        return [99];
      }
    }
  }));
  let o;
  try {
    ({
      Object: o
    } = globalThis);
  } finally {}
  return o.values({
    x: 7
  });
}