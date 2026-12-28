import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _ref, _ref2;
// The build must complete: an exported `const` starts with a static pattern that pure rewrites and
// goes on to alias an enum, and the field read above it builds the write index before the declaration
// is split. The alias leaves the module, so the reverse mapping stays open: `at` takes the generic helper.
enum E {
  X
}
const o = {
  rows: [1]
};
_includesMaybeArray(_ref = o.rows).call(_ref, 1);
export const parse = _JSON$parse;
export const a = E;
_at(_ref2 = E[0]).call(_ref2, 0);