import _Array$from from "@core-js/pure/actual/array/from";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includes from "@core-js/pure/actual/instance/includes";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// The build must complete: a `var` declaration in a loop body starts with a static pattern that pure
// rewrites, below two `typeof` guards, and the field read at the top builds the write index before
// the declaration is split. The guard still narrows `arg` to a string, and `C.from` takes the
// `Array.from` helper with the class as its receiver. The type of its result is not inferred, so
// `includes` takes the generic helper.
const o = {
  rows: [1]
};
_flatMaybeArray(_ref = o.rows).call(_ref);
function test(arg) {
  for (let i = 0; i < 1; i++) {
    if (typeof arg !== 'string') continue;
    if (typeof C === 'string') continue;
    var parse = _JSON$parse;
    var C = class extends Array {};
    var r = _atMaybeString(arg).call(arg, 0);
    var list = _Array$from.call(C, [1]);
    console.log(_atMaybeString(r).call(r, 0), _includes(list).call(list, 1));
  }
}
test('ok');