import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _ref;
// The build must complete: a `var` in a loop body starts with a static pattern that pure rewrites and
// goes on to alias an enum, and the field read above it builds the write index before the declaration
// is split. Only a `const` alias is followed to the enum, so the reverse mapping read through `a` is not
// narrowed and `at` takes the generic helper.
enum E {
  X
}
const o = {
  rows: [1]
};
_includesMaybeArray(_ref = o.rows).call(_ref, 1);
for (let i = 0; i < 2; i++) {
  var _ref2;
  var parse = _JSON$parse;
  var a = E;
  _at(_ref2 = a[0]).call(_ref2, 0);
}