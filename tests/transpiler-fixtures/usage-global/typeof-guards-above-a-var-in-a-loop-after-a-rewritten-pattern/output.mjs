import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
// A `var` declaration in a loop body starts with a static pattern, below two `typeof` guards. Global
// mode leaves the declaration whole: the guard narrows `arg` to a string, and `C.from` adds the module
// of `Array.from`. The type of its result is not inferred, so `includes` adds the array, string and
// iterator modules.
const o = {
  rows: [1]
};
o.rows.flat();
function test(arg) {
  for (let i = 0; i < 1; i++) {
    if (typeof arg !== 'string') continue;
    if (typeof C === 'string') continue;
    var {
        parse
      } = JSON,
      C = class extends Array {},
      r = arg.at(0),
      list = C.from([1]);
    console.log(r.at(0), list.includes(1));
  }
}
test('ok');