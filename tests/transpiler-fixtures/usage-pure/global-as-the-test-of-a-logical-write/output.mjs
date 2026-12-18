import _globalThis from "@core-js/pure/actual/global-this";
import _Object$values from "@core-js/pure/actual/object/values";
// A global object used only as a test is not the write target.
// Reading Object through the pattern still needs Object.values.
export function read(key) {
  const out = {};
  (function (flag) {
    (flag && out)[key] = 1;
  })(_globalThis);
  let o;
  try {
    ({
      Object: o
    } = _globalThis);
  } finally {}
  return _Object$values({
    x: 7
  });
}