import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
import _at from "@core-js/pure/actual/instance/at";
var _ref;
// Replacing map through a second name for the field can make it return
// a string. The subsequent at call needs support for strings as well as arrays.
class Table {
  rows = [2];
}
const table = new Table();
const rows = table.rows;
const other = rows;
other.map = () => 'xy';
use(_at(_ref = _mapMaybeArray(rows).call(rows, x => x)).call(_ref, 1));