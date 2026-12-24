import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Reading a copy, a row or the whole list elsewhere changes no cell of the table, so `at` gets the
// string version in nested loops. A row that a pattern picks and the file changes leaves its cells
// unknown, and `includes` stays generic.
const table = [['ab', 'cd'], ['ef']];
function first(size) {
  use(_mapMaybeArray(table).call(table, row => row.length), _concatMaybeArray(table).call(table).length);
  for (const row of table) for (const cell of row) if (cell.length === size) return _atMaybeString(cell).call(cell, 0);
}
const rows = [['ab', 'cd'], ['ef']];
const [head] = rows;
head[0] = [7];
function read() {
  for (const row of rows) for (const cell of row) return _includes(cell).call(cell, 7);
}
use(first(2), read());