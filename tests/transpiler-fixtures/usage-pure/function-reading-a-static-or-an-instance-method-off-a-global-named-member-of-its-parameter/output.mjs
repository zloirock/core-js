import _Array$from from "@core-js/pure/actual/array/from";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _globalThis from "@core-js/pure/actual/global-this";
// One call hands `pick` the global object and the other an object whose `Array` member is an
// array. The static read takes the `Array.from` helper only when the constructor it finds is
// `Array`, and the other read takes the instance helper of `flat`.
function pick(value) {
  var _ref, _ref2;
  return value === _globalThis ? (_ref = value.Array, _ref === Array ? _Array$from([2]) : _ref.from([2]))[0] : _flatMaybeArray(_ref2 = value.Array).call(_ref2)[0];
}
export const pair = [pick(_globalThis), pick({
  Array: [[1]]
})];