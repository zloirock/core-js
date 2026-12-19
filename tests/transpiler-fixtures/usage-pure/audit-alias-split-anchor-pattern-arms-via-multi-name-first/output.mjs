import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$getOwnPropertyNames from "@core-js/pure/actual/object/get-own-property-names";
// Multi-name destructuring from `globalThis` resolves each aliased constructor independently.
var MN1, MN2;
var {
  Object: MN1,
  Array: MN2
} = _globalThis;
export const viaMultiNameFirst = _Object$getOwnPropertyNames(target2);
export const viaMultiNameSecond = _Array$from(iter);