import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// When the global object is the right operand, a truthy flag
// sends the replacement to the object the pattern reads.
export function read(key, pick) {
  (function (root) {
    (pick && root)[key] = {
      values() {
        return [99];
      }
    };
  })(globalThis);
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