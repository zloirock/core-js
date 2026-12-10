import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2, _ref3;
// Nullable ternary branches (`c ? arr : null`) fold away for an unknown runtime `flag`,
// narrowing `exprBody(flag)` / `blockBody(flag)` to Array, while a non-nullish conflict
// (`c ? arr : 's'`) degrades to generic `_includes`.
declare const flag: boolean;
const arr: number[] = [1];
const exprBody = (c: boolean) => c ? arr : null;
_atMaybeArray(_ref = exprBody(flag)).call(_ref, 0);
const blockBody = (c: boolean) => {
  return c ? arr : null;
};
_includesMaybeArray(_ref2 = blockBody(flag)).call(_ref2, 1);
const conflict = (c: boolean) => c ? arr : 's';
// @ts-expect-error a call on a union receiver tsc cannot type is the shape under test
_includes(_ref3 = conflict(flag)).call(_ref3, 1);