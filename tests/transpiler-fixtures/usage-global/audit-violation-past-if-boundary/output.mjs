import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Conditional reassignment of `let x` from array to string inside an `if` branch widens `x.at(0)`
// after the block to both `es.array.at` and `es.string.at`.
let x = [1, 2, 3];
if (Math.random()) {
  x = 'hello';
}
x.at(0);