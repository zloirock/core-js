import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2, _ref3, _ref4, _ref5, _ref6;
// A JSX tag names its binding to a renderer, so reference-enumeration narrows drop to generic
// `_at`: array element type, object-literal alias closure, and class static field closure.
// Each shape is paired with a tag-free control that keeps `_atMaybeArray`.
const elementRetype = [['a']];
export const viaElement = _at(_ref = elementRetype[0]).call(_ref, 0);
const aliasClosure = {
  xs: ['a']
};
export const viaAlias = _at(_ref2 = aliasClosure.xs).call(_ref2, 0);
class FieldBox {
  static xs = ['a'];
}
export const viaClass = _at(_ref3 = FieldBox.xs).call(_ref3, 0);
export const tags = [<elementRetype.Sub x={1} />, <aliasClosure.Sub x={2} />, <FieldBox.Sub x={3} />];

// Controls: identical shapes with no JSX tag escape keep `_atMaybeArray`.
const cleanElement = [['a']];
const cleanAlias = {
  xs: ['a']
};
class CleanFieldBox {
  static xs = ['a'];
}
export const clean = [_atMaybeArray(_ref4 = cleanElement[0]).call(_ref4, 0), _atMaybeArray(_ref5 = cleanAlias.xs).call(_ref5, 0), _atMaybeArray(_ref6 = CleanFieldBox.xs).call(_ref6, 0)];