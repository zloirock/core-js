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
