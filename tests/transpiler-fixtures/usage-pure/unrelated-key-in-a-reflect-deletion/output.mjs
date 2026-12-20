import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Reflect$deleteProperty from "@core-js/pure/actual/reflect/delete-property";
// A deletion of an unrelated property leaves Array.from available.
function clear(root) {
  _Reflect$deleteProperty(root || {}, 'unused');
}
clear(_globalThis);
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = _Array$from([7]);