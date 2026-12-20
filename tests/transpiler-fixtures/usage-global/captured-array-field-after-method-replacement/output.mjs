import "core-js/modules/es.array.at";
import "core-js/modules/es.array.map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.at";
// Replacing map through a second name for the field can make it return
// a string. The subsequent at call needs support for strings as well as arrays.
class Table {
  rows = [2];
}
const table = new Table();
const rows = table.rows;
const other = rows;
other.map = () => 'xy';
use(rows.map(x => x).at(1));