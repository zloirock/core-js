import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// A global object used only as a test is not the write target.
// Reading Object through the pattern still needs Object.values.
export function read(key) {
  const out = {};
  (function (flag) {
    (flag && out)[key] = 1;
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