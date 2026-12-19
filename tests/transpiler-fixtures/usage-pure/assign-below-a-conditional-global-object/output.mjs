import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// Object.assign writes on the selected global object's constructor.
(function (root) {
  _Object$assign((root || {}).Object, {
    values: () => [99]
  });
})(_globalThis);
let o;
try {
  ({
    Object: o
  } = _globalThis);
} finally {/* empty */}
export const r = o.values({
  a: 7
});