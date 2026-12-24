import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reading a copy, a row or the whole list elsewhere changes no cell of the table, so `at` gets the
// string version in nested loops. A row that a pattern picks and the file changes leaves its cells
// unknown, and `includes` stays generic.
const table = [['ab', 'cd'], ['ef']];
function first(size) {
  use(table.map(row => row.length), table.concat().length);
  for (const row of table) for (const cell of row) if (cell.length === size) return cell.at(0);
}
const rows = [['ab', 'cd'], ['ef']];
const [head] = rows;
head[0] = [7];
function read() {
  for (const row of rows) for (const cell of row) return cell.includes(7);
}
use(first(2), read());