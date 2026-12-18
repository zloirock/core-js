import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// The key can replace Object before the pattern reads it.
// In that case the replacement supplies its own values method.
export function read(key) {
  globalThis[key] = {
    values() {
      return [99];
    }
  };
  let O;
  try {
    ({
      items: O
    } = globalThis);
  } finally {
    ({
      Object: O
    } = globalThis);
  }
  return O.values({
    x: 7
  });
}