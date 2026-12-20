import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// Writing an unrelated key must leave the polyfill for Array.from available.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
const assign = _Object$assign;
function install(root) {
  assign(root || {}, {
    hello: 1
  });
}
install(_globalThis);
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = _Array$from([7]);