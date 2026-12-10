import _Array$from from "@core-js/pure/actual/array/from";
import _Set from "@core-js/pure/actual/set/constructor";
// Top-level destructure with a ConditionalExpression receiver synthesizes `{ from: _Array$from }`
// on the `Array` arm while preserving `_Set` on the alternate arm.
const cond = Math.random() > 0.5;
const {
  from
} = cond ? {
  from: _Array$from
} : _Set;
export { from };