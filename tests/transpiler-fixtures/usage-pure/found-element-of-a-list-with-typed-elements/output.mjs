import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _trimMaybeString from "@core-js/pure/actual/string/instance/trim";
// The type of an element says that it is a string even where the literal does not spell one. Reading
// the list or a found element elsewhere does not change that, and `at` gets the string version. A
// function that stores an array keeps `includes` generic.
function firstName(first: string) {
  const names = [first, _trimMaybeString(first).call(first), 'cd'];
  for (const it of names) console.log(it);
  const found = _findMaybeArray(names).call(names, it => it.length > 1)!;
  return _atMaybeString(found).call(found, 0);
}
class Codes {
  list = [prefix, 'ef'];
  first() {
    var _ref;
    const found = _findMaybeArray(_ref = this.list).call(_ref, it => it)!;
    return _atMaybeString(found).call(found, -1);
  }
}
const prefix = 'gh';
function change(list: any[]) {
  list[0] = [7];
}
function cell(first: string) {
  const cells = [first, 'cd'];
  change(cells);
  const found = _findLastMaybeArray(cells).call(cells, it => it)!;
  return _includes(found).call(found, '7');
}
use(firstName('ab'), new Codes().first(), cell('ab'));