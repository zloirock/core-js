import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// Object.assign reads its fourth argument as a source. The original
// Array still needs the from polyfill after destructuring.
function copy(target, ...sources) {
  for (let i = 0; i < sources.length; i++) {
    const source = sources[i];
    for (const key in source) target[key] = source[key];
  }
  return target;
}
const assign = _Object$assign;
function install(root) {
  assign({}, {}, {}, root);
}
install(_globalThis);
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = _Array$from([7]);