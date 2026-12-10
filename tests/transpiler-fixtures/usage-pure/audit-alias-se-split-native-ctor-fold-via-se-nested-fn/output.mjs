import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// A sequence write inside a nested function is not unconditional in the binding scope,
// so the read keeps the runtime constructor guard even after calling `assign()`.
let A4;
function assign() {
  ({
    Array: A4
  } = _globalThis);
}
assign();
export const viaSeNestedFn = (A4 === Array ? _Array$from : A4.from.bind(A4))([7]);