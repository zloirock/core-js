import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
var _ref;
// Optional dispatch over a sequence receiver with side effects: the stable receiver is reused,
// its prefix runs once in the nullish guard test, and only a computed key's effect stays in the alternate.
const arr = [3, [1, 2]];
export const a1 = null == (eff(), arr) ? void 0 : _flatMaybeArray(arr).call(arr);
export const a2 = null == (eff(), arr) ? void 0 : _atMaybeArray(arr).call(arr, 1);
export const a3 = null == (eff(), arr) ? void 0 : (eff2(), _flatMaybeArray(arr).call(arr));
export const a4 = null == (_ref = null == (eff(), arr) ? void 0 : _flatMaybeArray(arr).call(arr)) ? void 0 : _atMaybeArray(_ref).call(_ref, 0);
// Negatives: a bare reusable receiver keeps a plain nullish test, and a pure prefix adds no effect.
export const a5 = arr == null ? void 0 : (eff2(), _flatMaybeArray(arr).call(arr));
export const a6 = null == (0, arr) ? void 0 : _flatMaybeArray(arr).call(arr);
export const r = [a1, a2, a3, a4, a5, a6];