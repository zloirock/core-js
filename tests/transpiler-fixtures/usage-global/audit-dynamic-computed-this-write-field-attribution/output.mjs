import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Dynamic key write `this[key] = "x"` widens `this.a` (`es.array.at` + `es.string.at`),
// and literal key write `this["b"] = "x"` widens `this.b` (`es.array.includes` + `es.string.includes`).
class Dynamic {
  a = [1, 2, 3];
  dyn(key) {
    this[key] = "x";
    return this.a.at(0);
  }
}
class Literal {
  b = [4, 5, 6];
  lit() {
    this["b"] = "x";
    return this.b.includes("x");
  }
}
const d = new Dynamic();
export const x = [d.dyn(0), d.dyn("a")];
export const y = new Literal().lit();