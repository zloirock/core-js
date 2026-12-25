import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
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
    use(pick(source).includes('a'));
    function pick(row: Cells) {
      return row.cells;
    }
  }
}
use(new Holder(), read({
  cells: 'ab'
}).at(0));
function read<Cells extends {
  cells: string;
}>(source: Cells) {
  return source.cells;
}