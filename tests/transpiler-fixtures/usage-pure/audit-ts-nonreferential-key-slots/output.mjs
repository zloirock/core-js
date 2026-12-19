import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _Map from "@core-js/pure/actual/map/constructor";
var _ref, _ref2, _ref3, _ref4;
// Type-space property signatures, enum members, auto-accessors and abstract member
// keys do not reserve `_ref` (so the first memo takes `_ref`), and global-shaped
// abstract member names stay unrewritten.
interface Sig {
  _ref: number;
}
export const r1 = _atMaybeArray(_ref = [10, 20]).call(_ref, 0);
enum Members {
  _ref
}
export const r2 = _flatMaybeArray(_ref2 = [[1], [2]]).call(_ref2);
class Acc {
  accessor _ref = 1;
}
export const r3 = _includesMaybeArray(_ref3 = [3, 4]).call(_ref3, 3);
abstract class AbsProp {
  abstract _ref: number;
}
export const r4 = _findLastMaybeArray(_ref4 = [5, 6]).call(_ref4, x => x > 5);
abstract class Contract {
  abstract Map: number;
  abstract Promise(): void;
}
export const r5 = new _Map();
export type { Sig };
export { Members, Acc, AbsProp, Contract };