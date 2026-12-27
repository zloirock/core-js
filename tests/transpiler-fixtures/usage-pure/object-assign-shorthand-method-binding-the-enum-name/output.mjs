import _at from "@core-js/pure/actual/instance/at";
import _Object$assign from "@core-js/pure/actual/object/assign";
var _ref;
// The build must complete: a shorthand method in `Object.assign` that may write a slot of a merged enum
// has no write target of its own to look at. Its parameter named after the enum belongs to the method.
// The possible write leaves the type of `E[0]` open, so `at` keeps the generic helper.
enum E {
  A = 0
}
enum E {
  B = 1
}
declare const other: {
  E: any;
};
_Object$assign(other.E, {
  '0'(E: any) {}
});
use(_at(_ref = E[0]).call(_ref, 0));