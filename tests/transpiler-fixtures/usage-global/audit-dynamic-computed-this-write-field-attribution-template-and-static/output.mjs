import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.includes";
// Template key write `this[`c`] = "x"` widens `this.c` (`es.array.includes` + `es.string.includes`),
// while an unwritten field in `Static` stays narrowed strictly to `es.array.at`.
class Template {
  c = [7, 8, 9];
  tpl() {
    this[`c`] = "x";
    return this.c.includes("x");
  }
}
class Static {
  items = [1, 2, 3];
  read() {
    return this.items.at(0);
  }
}
export const z = new Template().tpl();
export const kept = new Static().read();