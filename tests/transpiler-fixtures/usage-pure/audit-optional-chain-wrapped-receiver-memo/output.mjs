import _includes from "@core-js/pure/actual/instance/includes";
var _ref;
// A parenthesized optional-chain member receiver `(arr?.b).includes(1)` is memoized
// into `_ref` so `b` is read once for both helper lookup and `.call`.
const arr: any[] = [1, 2];
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_includes(_ref = arr?.b).call(_ref, 1);