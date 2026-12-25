import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Functions declared below their callers take the first member of a type made of two parts: the
// tuple says it is a list, the other part says it is a string. Both hold, so `at` and `includes`
// get the versions for any receiver.
interface First {
  0: string;
}
function main(left, right) {
  var _ref, _ref2;
  use(_at(_ref = named(left)).call(_ref, 0));
  use(_includes(_ref2 = inline(right)).call(_ref2, 'a'));
}
function named(value: ([string[]] & First)[0]) {
  return value;
}
function inline(value: ([string[]] & {
  0: string;
})[0]) {
  return value;
}