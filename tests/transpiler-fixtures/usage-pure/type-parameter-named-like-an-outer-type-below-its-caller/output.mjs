import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref2;
// Functions declared below their callers take a type parameter named like a type of the file: the
// constraint of the parameter decides what the methods get, never the outer type, so `includes` and
// `at` get the string versions.
interface Cells {
  cells: string[];
}
class Holder<Cells extends {
  cells: string;
}> {
  first(source: Cells) {
    var _ref;
    use(_includesMaybeString(_ref = pick(source)).call(_ref, 'a'));
    function pick(row: Cells) {
      return row.cells;
    }
  }
}
use(new Holder(), _atMaybeString(_ref2 = read({
  cells: 'ab'
})).call(_ref2, 0));
function read<Cells extends {
  cells: string;
}>(source: Cells) {
  return source.cells;
}