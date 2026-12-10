import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// A `let` binding reassigned after the arrow invalidates the enclosing `typeof` guard inside the
// deferred arrow, widening `x.at(-1)` to both `es.array.at` and `es.string.at`.
declare let x: string | number[];
let fn;
if (typeof x === "string") {
  fn = () => x.at(-1);
}
x = [1];