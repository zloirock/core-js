import _at from "@core-js/pure/actual/instance/at";
// Both defaults belong to the selected array element. Read the computed key once,
// then supply at and finish the outer pattern on the same element.
const [_ref] = [flag ? row : other],
  {
    a: _ref2 = {}
  } = _ref,
  {
    b: _ref3 = {}
  } = _ref2,
  {
    [(effect(), "c")]: value
  } = _ref3,
  at = _at(_ref3),
  {
    d
  } = _ref;
use(value, at, d);