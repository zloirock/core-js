import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
// IIFE-param default holding a conditional receiver `({ from } = cond ? Array : Iterator)`:
// both branches contribute their own static polyfill (`_Array$from` and `_Iterator$from`) in
// mirrored object literals.
const result = (({
  from
} = cond ? {
  from: _Array$from
} : {
  from: _Iterator$from
}) => from([1, 2]))();
result;