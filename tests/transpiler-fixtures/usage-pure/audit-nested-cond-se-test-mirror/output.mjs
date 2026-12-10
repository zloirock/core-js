import _Array$from from "@core-js/pure/actual/array/from";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
// Both conditional branches (`globalThis : self`) resolve to equivalent realm globals, so the
// ternary collapses into a sequence preserving the effectful test `(log.push(1), c, { Array: {
// from: _Array$from } })` without repeating the branch choice.
let log = [];
let c = true;
const {
  Array: {
    from
  }
} = (_pushMaybeArray(log).call(log, 1), c, {
  Array: {
    from: _Array$from
  }
});
from([1]);