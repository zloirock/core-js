import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Numeric enum members (`Zero = 0`, `One = 1`) index distinct tuple slots: `tup[NumKey.Zero]` resolves
// to `string[]` (`_atMaybeArray`) and `tup[NumKey.One]` resolves to `string` (`_includesMaybeString`).
enum NumKey {
  Zero = 0,
  One = 1
}
const tup: [string[], string] = [['x'], 'y'];
_atMaybeArray(_ref = tup[NumKey.Zero]).call(_ref, 0);
_includesMaybeString(_ref2 = tup[NumKey.One]).call(_ref2, 'y');