import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// Functions declared below their callers take a parameter whose members need the scope around to be
// read: an overload behind a computed key, an intersection with an alias of a union. `at` gets the
// string version, and `includes` stays general over a string or an array.
const key = 'get';
type Either = {
  get(index: number): string;
} | {
  get(index: boolean): string;
};
type Lists = {
  get(index: unknown): string[];
};
use(_atMaybeString(_ref = keyed(holder)).call(_ref, 0));
use(_includes(_ref2 = mixed(source)).call(_ref2, 'a'));
function keyed(box: {
  [key](index: number): string;
  get(index: unknown): string[];
}) {
  return box.get(1);
}
function mixed(box: Either & Lists) {
  return box.get(1);
}