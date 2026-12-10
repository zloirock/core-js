import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// A field write through a cast-wrapped slot read `(castWritten.a as any).cells = 5` breaks the
// narrow premise and widens `this.cells.at(3)` to generic `.at`.
const castWritten = {
  a: {
    cells: ['w'],
    peek() {
      return this.cells.at(3);
    }
  }
};
(castWritten.a as any).cells = 5;
castWritten.a.peek();