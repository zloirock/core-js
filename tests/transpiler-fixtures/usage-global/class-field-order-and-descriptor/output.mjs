import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Inherited static `this.rows` before subclass override narrows `.includes` to String, subclass
// `B.rows` narrows `.find` to Array, and `Object.defineProperty` on `b.own` widens `.at`.
class A {
  static rows = "abc";
  get own() {
    return [5];
  }
}
class B extends A {
  static previous = this.rows.includes("a");
  static rows = [7];
}
const b = new B();
const first = b.own.at(0);
Object.defineProperty(b, "own", {
  value: "xyz"
});
export const result = [B.previous, B.rows.find(Boolean), first, b.own.at(-1)];