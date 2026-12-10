import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// Declaration-merged interfaces combine `extends` clauses from every declaration (`Base.items` and `Mixin.meta`).
interface Base {
  items: number[];
}
interface Mixin {
  meta: string[];
}
interface Box extends Base {}
interface Box extends Mixin {}
declare const b: Box;
_atMaybeArray(_ref = b.items).call(_ref, -1);
_includesMaybeArray(_ref2 = b.meta).call(_ref2, 'a');